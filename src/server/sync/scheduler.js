// Sincronización automática con football-data.org (RF6, RF9): cada SYNC_INTERVAL_MINUTES (10 por defecto)
// actualiza los partidos de la temporada actual; al guardarlos se recalcula la clasificación y salen los avisos
// en directo (goles, finales, cambios de clasificación). Una vez por hora, también los goleadores.
// La primera vuelta va un minuto después de arrancar; tras fallos seguidos espera cada vez más (hasta una hora).
// Reutiliza executeSync (runs.js): queda registrada en sync_runs igual que los botones de 20 · Administración,
// y si ya hay una en curso (p. ej. la lanzó un admin), esa vuelta se salta.
// Sin token (FOOTBALL_ORG_API) o con SYNC_INTERVAL_MINUTES=0 no hace nada.

import { config } from '../config.js';
import { AppError } from '../errors/AppError.js';
import { resolveSeason } from '../utils/seasons.js';
import { executeSync } from './runs.js';

const SCORERS_EVERY_MS = 60 * 60 * 1000; // Goleadores como mucho una vez por hora (cuidan la cuota del plan gratuito)
const FIRST_ROUND_DELAY_MS = 60 * 1000; // Al arrancar se espera un minuto: reinicios seguidos (node --watch, despliegues) no gastan cuota
const MAX_SKIPPED_ROUNDS = 6; // Tras fallos seguidos se saltan 1, 3, 6… vueltas (como mucho una hora con 10 min)

let timer = null;
let running = null;
let stopped = false;
let lastScorersAt = 0;
let failures = 0; // Vueltas seguidas con algún fallo
let skipRounds = 0; // Vueltas que quedan por saltar tras esos fallos

async function syncOnce() {
  const { season } = await resolveSeason();
  const resources = ['matches'];
  if (Date.now() - lastScorersAt >= SCORERS_EVERY_MS) resources.push('scorers');
  let failed = false;
  for (const resource of resources) {
    if (stopped) return; // Se está cerrando el servidor: no se empieza otro recurso
    try {
      await executeSync(resource, season);
      if (resource === 'scorers') lastScorersAt = Date.now();
    } catch (error) {
      // Otra en curso (p. ej. la lanzó un admin) no es un fallo: esa vuelta simplemente se salta
      if (error instanceof AppError && error.status === 409) continue;
      failed = true;
      const reason = error instanceof AppError ? error.message : (error?.code ?? error?.message);
      console.warn(`[sync] La sincronización automática de ${resource} ha fallado: ${reason}`);
    }
  }
  // Sin conexión, token inválido o cuota agotada: se espera cada vez más antes de volver a intentarlo
  failures = failed ? failures + 1 : 0;
  skipRounds = failed ? Math.min(2 ** failures - 1, MAX_SKIPPED_ROUNDS) : 0;
  if (failed) console.warn(`[sync] Próximo intento dentro de ${skipRounds + 1} vuelta(s)`);
}

function tick() {
  if (running || stopped) return; // La anterior todavía no ha terminado
  if (skipRounds > 0) {
    skipRounds -= 1;
    return;
  }
  running = syncOnce()
    .catch((error) => console.warn('[sync] No se ha podido sincronizar:', error?.code ?? error?.message))
    .finally(() => {
      running = null;
    });
}

/** Arranca la sincronización periódica (server.js). La primera vuelta, al minuto; los goleadores, a la hora. */
export function startSyncScheduler() {
  if (!config.footballDataToken || config.syncIntervalMinutes === 0) {
    console.log('[sync] Sincronización automática apagada (sin FOOTBALL_ORG_API o con SYNC_INTERVAL_MINUTES=0)');
    return;
  }
  console.log(`[sync] Sincronización automática cada ${config.syncIntervalMinutes} min`);
  stopped = false;
  lastScorersAt = Date.now(); // Los datos cargados ya traen goleadores: la primera de goleadores, a la hora
  timer = setTimeout(() => {
    tick();
    timer = setInterval(tick, config.syncIntervalMinutes * 60 * 1000);
    timer.unref();
  }, FIRST_ROUND_DELAY_MS);
  timer.unref();
}

/** Para el temporizador y espera a que termine el recurso en curso (cierre ordenado; no empieza otro) */
export function stopSyncScheduler() {
  stopped = true;
  clearTimeout(timer);
  clearInterval(timer);
  timer = null;
  return running ?? Promise.resolve();
}
