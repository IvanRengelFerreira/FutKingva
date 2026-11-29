// Sincronización automática con football-data.org (RF6, RF9): cada SYNC_INTERVAL_MINUTES (10 por defecto)
// actualiza los partidos de la temporada actual; al guardarlos se recalcula la clasificación y salen los avisos
// en directo (goles, finales, cambios de clasificación). Cada SCORERS_EVERY vueltas, también los goleadores.
// Reutiliza executeSync (runs.js): queda registrada en sync_runs igual que los botones de 20 · Administración,
// y si ya hay una en curso (p. ej. la lanzó un admin), esa vuelta se salta.
// Sin token (FOOTBALL_ORG_API) o con SYNC_INTERVAL_MINUTES=0 no hace nada.

import { config } from '../config.js';
import { AppError } from '../errors/AppError.js';
import { resolveSeason } from '../utils/seasons.js';
import { executeSync } from './runs.js';

const SCORERS_EVERY = 6; // Con 10 minutos, los goleadores una vez por hora (cuidan la cuota del plan gratuito)

let timer = null;
let round = 0;
let running = null;

async function syncOnce() {
  round += 1;
  const { season } = await resolveSeason();
  const resources = round % SCORERS_EVERY === 1 ? ['matches', 'scorers'] : ['matches'];
  for (const resource of resources) {
    try {
      await executeSync(resource, season);
    } catch (error) {
      // Un fallo (sin conexión, cuota agotada, otra en curso…) no para las siguientes vueltas
      const reason = error instanceof AppError ? error.message : (error?.code ?? error?.message);
      console.warn(`[sync] La sincronización automática de ${resource} ha fallado: ${reason}`);
    }
  }
}

function tick() {
  if (running) return; // La anterior todavía no ha terminado
  running = syncOnce()
    .catch((error) => console.warn('[sync] No se ha podido sincronizar:', error?.code ?? error?.message))
    .finally(() => {
      running = null;
    });
}

/** Arranca la sincronización periódica (server.js). La primera vuelta va al momento. */
export function startSyncScheduler() {
  if (!config.footballDataToken || config.syncIntervalMinutes === 0) {
    console.log('[sync] Sincronización automática apagada (sin FOOTBALL_ORG_API o con SYNC_INTERVAL_MINUTES=0)');
    return;
  }
  console.log(`[sync] Sincronización automática cada ${config.syncIntervalMinutes} min`);
  tick();
  timer = setInterval(tick, config.syncIntervalMinutes * 60 * 1000);
}

/** Para el temporizador y espera a que termine la vuelta en curso (cierre ordenado) */
export function stopSyncScheduler() {
  if (timer) clearInterval(timer);
  timer = null;
  return running ?? Promise.resolve();
}
