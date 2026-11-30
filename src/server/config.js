// Variables de entorno del servidor, leídas y comprobadas al arrancar.
// En local salen de src/server/.env (copia de .env.example); en Docker, del entorno.

import { fileURLToPath } from 'node:url';

try {
  process.loadEnvFile(new URL('./.env', import.meta.url));
} catch {
  // Sin .env: las variables tienen que venir del entorno.
}

function required(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `Falta la variable de entorno ${name}: en desarrollo, en src/server/.env (copia .env.example); ` +
        'con Docker, en el .env de la raíz del repositorio (copia .env.example de la raíz).',
    );
  }
  return value;
}

function readBoolean(name, fallback) {
  const value = process.env[name];
  if (value === undefined || value === '') return fallback;
  return ['1', 'true', 'yes'].includes(value.toLowerCase());
}

function readNonNegative(name, fallback) {
  const value = process.env[name];
  if (value === undefined || value === '') return fallback;
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : fallback;
}

export const config = {
  port: Number(process.env.PORT) || 3000,
  databaseUrl: required('DATABASE_URL'),
  // Firma la cookie de sesión. Texto largo y aleatorio (ver .env.example)
  sessionSecret: required('SESSION_SECRET'),
  isProduction: process.env.NODE_ENV === 'production',
  // Cookie de sesión solo por HTTPS. Por defecto, en producción sí. En Docker en local (http://localhost)
  // va COOKIE_SECURE=false; detrás de un proxy con HTTPS (Caddy), true y TRUST_PROXY=1.
  cookieSecure: readBoolean('COOKIE_SECURE', process.env.NODE_ENV === 'production'),
  // Número de proxies delante del servidor (para que Express vea la IP y el HTTPS reales). Sin proxy, 0.
  trustProxy: Number(process.env.TRUST_PROXY) || 0,
  // Web compilada que sirve Express (en Docker la copia el Dockerfile). Sin carpeta, solo la API (desarrollo con Vite).
  clientDir: process.env.CLIENT_DIR || fileURLToPath(new URL('../client/dist', import.meta.url)),
  // Simulador de partidos de la demo: milisegundos reales que dura cada minuto de partido
  simulatorTickMs: Number(process.env.SIMULATOR_TICK_MS) || 3000,
  // Sincronización automática con football-data.org (RF6): minutos entre una y otra. 0 la apaga.
  // Solo funciona con FOOTBALL_ORG_API; sin token, la web va con los datos que ya tiene la BD.
  syncIntervalMinutes: readNonNegative('SYNC_INTERVAL_MINUTES', 10),
  footballDataToken: process.env.FOOTBALL_ORG_API || '',
  // Importación de FotMob (estadísticas avanzadas, valoraciones y árbitros): horas entre una y otra. 0 la apaga.
  fotmobSyncHours: readNonNegative('FOTMOB_SYNC_HOURS', 24),
};
