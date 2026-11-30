// Importación diaria desde FotMob en el propio servidor (sin cron ni pasos a mano): lo que hacen
// `npm run import:appearances`, `import:stats` e `import:referees`, solo para la temporada actual.
//   1. Apariciones y valoraciones por partido (incremental: solo pide los partidos nuevos).
//   2. Estadísticas de temporada de los jugadores (xG, % de pase, pases clave, valoración…).
//   3. Árbitros: quién pitó cada partido, tarjetas y estadísticas de temporada.
// Se comprueba cada hora y se lanza si la última vez fue hace FOTMOB_SYNC_HOURS (24 por defecto) o más; así,
// si la instancia ha estado apagada (Learner Lab), se pone al día a los pocos minutos de arrancar.
// Cada paso deja su fila en sync_runs (source FOTMOB) y la vuelta entera otra con resource 'daily', que es la
// que se mira para saber cuándo fue la última. Un fallo (FotMob caído o con otro formato) no toca los datos
// que ya hay y se reintenta a las 3 horas. Las correcciones de un editor (field_sources) se respetan.
// Dorsales y retratos cambian poco: siguen a mano (npm run import:shirts / import:photos).
// FOTMOB_SYNC_HOURS=0 la apaga.

import { config } from '../config.js';
import { prisma } from '../db.js';
import { resolveSeason } from '../utils/seasons.js';
import { importSeasonAppearances, loadReferenceData as loadAppearancesData } from './importAppearances.js';
import { importSeasonPlayerStats, loadReferenceData as loadStatsData } from './importPlayerStats.js';
import { importReferees } from './importReferees.js';

const SOURCE = 'FOTMOB';
const RESOURCE = 'daily';
const CHECK_EVERY_MS = 60 * 60 * 1000; // Se mira cada hora si ya toca
const FIRST_CHECK_DELAY_MS = 5 * 60 * 1000; // Tras arrancar, 5 minutos: no se junta con la primera de football-data
const MAX_SMALLINT = 32767;
const RETRY_AFTER_ERROR_HOURS = 3; // Tras un fallo o un corte no se espera un día entero

let timer = null;
let running = null;
let stopped = false;

// Los pasos, en orden: las estadísticas y los árbitros usan los partidos ya enlazados con FotMob (fm_id)
const STEPS = [
  {
    name: 'apariciones',
    run: async (season) => {
      const result = await importSeasonAppearances(season, true, await loadAppearancesData());
      return { records: result.created + result.updated, requests: result.requests, missed: result.failedMatches };
    },
  },
  {
    name: 'estadísticas',
    run: async (season) => {
      const result = await importSeasonPlayerStats(season, true, await loadStatsData(false));
      return { records: result.created + result.updated, requests: result.requests };
    },
  },
  {
    name: 'árbitros',
    run: async () => {
      const result = await importReferees();
      return {
        records: result.seasonStatsWritten + result.matchesLinked,
        requests: result.requests,
        missed: result.failedMatches,
      };
    },
  },
];

// Toca si la última vuelta terminada fue hace FOTMOB_SYNC_HOURS; si falló o se cortó (ERROR), a las 3 horas.
// Una que sigue en RUNNING no cuenta: al arrancar el servidor se cierra como ERROR (startFotmobDaily).
async function isDue() {
  const last = await prisma.sync_runs.findFirst({
    where: { source: SOURCE, resource: RESOURCE, status: { in: ['OK', 'ERROR'] } },
    orderBy: { started_at: 'desc' },
    select: { started_at: true, status: true },
  });
  if (!last) return true;
  const hours =
    last.status === 'OK' ? config.fotmobSyncHours : Math.min(RETRY_AFTER_ERROR_HOURS, config.fotmobSyncHours);
  return Date.now() - last.started_at.getTime() >= hours * 60 * 60 * 1000;
}

async function runOnce() {
  if (!(await isDue())) return;
  const { season } = await resolveSeason();
  const run = await prisma.sync_runs.create({
    data: { source: SOURCE, resource: RESOURCE, season_id: season.id, status: 'RUNNING' },
  });
  console.log(`[fotmob] Importación diaria de ${season.label}…`);
  let records = 0;
  let requests = 0;
  let missed = 0; // Partidos que FotMob no devolvió: la importación es incremental y se recogen la vez siguiente
  const failed = [];
  for (const step of STEPS) {
    if (stopped) break; // Se está cerrando el servidor: no se empieza otro paso
    try {
      const result = await step.run(season);
      records += result.records;
      requests += result.requests;
      missed += result.missed ?? 0;
    } catch (error) {
      // Un paso que falla no para los siguientes (los árbitros no dependen de las estadísticas)
      failed.push(step.name);
      console.warn(`[fotmob] Ha fallado la importación de ${step.name}:`, error?.code ?? error?.message);
    }
  }
  const notes = [
    failed.length && `Ha fallado: ${failed.join(', ')}`,
    stopped && 'Cortada al cerrar el servidor',
    missed > 0 && `${missed} partidos no han podido descargarse`,
  ].filter(Boolean);
  await prisma.sync_runs.update({
    where: { id: run.id },
    data: {
      // Cortada a medias cuenta como fallo: se repite a las 3 horas
      status: failed.length || stopped ? 'ERROR' : 'OK',
      records,
      requests: Math.min(requests, MAX_SMALLINT),
      error: notes.join(' · ') || null,
      finished_at: new Date(Math.max(Date.now(), run.started_at.getTime())),
    },
  });
  console.log(
    `[fotmob] Importación diaria terminada: ${records} filas, ${requests} peticiones${notes.length ? ` (${notes.join(' · ')})` : ''}`,
  );
}

function tick() {
  if (running || stopped) return;
  running = runOnce()
    .catch((error) => console.warn('[fotmob] No se ha podido importar:', error?.code ?? error?.message))
    .finally(() => {
      running = null;
    });
}

/** Arranca la comprobación horaria (server.js). La primera, a los 5 minutos de arrancar. */
export function startFotmobDaily() {
  if (config.fotmobSyncHours === 0) {
    console.log('[fotmob] Importación diaria apagada (FOTMOB_SYNC_HOURS=0)');
    return;
  }
  console.log(`[fotmob] Importación de FotMob cada ${config.fotmobSyncHours} h`);
  stopped = false;
  // Una vuelta que sigue en RUNNING al arrancar se cortó con un reinicio (despliegue): se cierra como fallo
  prisma.sync_runs
    .updateMany({
      where: { source: SOURCE, resource: RESOURCE, status: 'RUNNING' },
      data: { status: 'ERROR', error: 'Cortada por un reinicio del servidor', finished_at: new Date() },
    })
    .catch((error) =>
      console.warn('[fotmob] No se han podido cerrar las vueltas cortadas:', error?.code ?? error?.message),
    );
  timer = setTimeout(() => {
    tick();
    timer = setInterval(tick, CHECK_EVERY_MS);
    timer.unref();
  }, FIRST_CHECK_DELAY_MS);
  timer.unref();
}

/**
 * Para la comprobación; el paso en curso no se espera (puede durar minutos): no empieza otro. Si el cierre corta
 * la vuelta, su fila se queda en RUNNING; al arrancar otra vez se cierra como ERROR y la importación se repite.
 */
export function stopFotmobDaily() {
  stopped = true;
  clearTimeout(timer);
  clearInterval(timer);
  timer = null;
}
