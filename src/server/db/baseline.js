// Pasa una BD que ya tenía las 6 migraciones antiguas a la migración única 0_init (unificadas el 28/11/2026).
// Solo cambia el registro de Prisma (tabla _prisma_migrations): NO toca las tablas ni los datos.
//
//   npm run db:baseline        (desde src/server, una sola vez, después de git pull y npm install)
//
// Qué hace según el registro:
//   · Ya solo tiene el 0_init nuevo (misma suma de control que el archivo) → nada.
//   · Tiene las 6 antiguas → en UNA transacción borra las otras 5 filas y pone a la de 0_init la suma de
//     control del 0_init nuevo (Prisma usa el sha256 del archivo). O todo o nada.
//   · Tiene solo las primeras (no se hizo migrate deploy tras el último pull) → antes aplica las que faltan,
//     sacándolas del último commit que las tenía (LAST_OLD_COMMIT), y después lo de arriba.
//   · Cualquier otra cosa → no toca nada y lo explica.

import { spawnSync } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import pg from 'pg';

try {
  process.loadEnvFile(new URL('../.env', import.meta.url));
} catch {
  // Sin .env: DATABASE_URL tiene que venir del entorno
}

const OLD_MIGRATIONS = [
  '0_init',
  '20261125205859_articles_content',
  '20261126191000_player_advanced_stats',
  '20261127023000_player_photos',
  '20261128213000_match_appearances_rating',
  '20261128214500_referee_photos',
];

// Último commit de backend con las 6 migraciones antiguas en prisma/migrations/ (no aplastar esa historia)
const LAST_OLD_COMMIT = '7d3b511';

const NEW_INIT_CHECKSUM = sha256(readFileSync(new URL('../prisma/migrations/0_init/migration.sql', import.meta.url)));

if (!process.env.DATABASE_URL) {
  console.error('Falta DATABASE_URL (copia .env.example como .env en src/server).');
  process.exit(1);
}

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();

try {
  let rows = await readMigrations();
  const init = rows.find((row) => row.migration_name === '0_init');

  // Con el 0_init nuevo ya está; las migraciones posteriores (p. ej. article_hidden) las aplica migrate deploy
  if (init?.checksum === NEW_INIT_CHECKSUM) {
    console.log('Esta BD ya tiene la migración única 0_init: no hace falta nada.');
    printStatus();
  } else if (!isOldPrefix(rows) || init.checksum === NEW_INIT_CHECKSUM) {
    console.error('El registro de migraciones no es el esperado; no se ha tocado nada.');
    console.error(`  Esperado: ${OLD_MIGRATIONS.join(', ')} (o solo las primeras)`);
    console.error(`  Hay:      ${rows.map((row) => row.migration_name).join(', ') || '(ninguna)'}`);
    console.error('Pregunta a Ivan.');
    process.exitCode = 1;
  } else {
    if (rows.length < OLD_MIGRATIONS.length) {
      await applyMissing(rows);
      rows = await readMigrations();
    }
    await switchToSingleInit();
    console.log('Hecho: la BD queda con la migración única 0_init (los datos no se han tocado).');
    printStatus();
  }
} finally {
  await client.end();
}

async function readMigrations() {
  const { rows: exists } = await client.query("SELECT to_regclass('_prisma_migrations') AS table_name");
  if (!exists[0].table_name) {
    console.error('Esta BD no tiene registro de migraciones: si está vacía, usa `npm run db:migrate`.');
    process.exit(1);
  }
  const { rows } = await client.query('SELECT * FROM _prisma_migrations ORDER BY started_at');
  return rows;
}

// Las primeras k migraciones antiguas (1 ≤ k ≤ 6), en orden, todas terminadas y sin deshacer
function isOldPrefix(rows) {
  return (
    rows.length > 0 &&
    rows.length <= OLD_MIGRATIONS.length &&
    rows.every((row, index) => row.migration_name === OLD_MIGRATIONS[index] && row.finished_at && !row.rolled_back_at)
  );
}

// Aplica las antiguas que faltan (cada una en su transacción y registrada como la registraría Prisma)
async function applyMissing(rows) {
  for (const name of OLD_MIGRATIONS.slice(rows.length)) {
    const sql = readOldMigration(name);
    console.log(`Aplicando la migración antigua que faltaba: ${name}`);
    await inTransaction(async () => {
      await client.query(sql);
      await client.query(
        `INSERT INTO _prisma_migrations (id, checksum, migration_name, started_at, finished_at, applied_steps_count)
         VALUES ($1, $2, $3, now(), now(), 1)`,
        [randomUUID(), sha256(sql), name],
      );
    }, `No se ha podido aplicar ${name} (no se ha cambiado nada de esa migración)`);
  }
}

// El registro pasa de las 6 antiguas a solo 0_init con la suma de control del archivo nuevo, de una vez
async function switchToSingleInit() {
  await inTransaction(async () => {
    await client.query("DELETE FROM _prisma_migrations WHERE migration_name <> '0_init'");
    await client.query("UPDATE _prisma_migrations SET checksum = $1, logs = NULL WHERE migration_name = '0_init'", [
      NEW_INIT_CHECKSUM,
    ]);
  }, 'No se ha podido cambiar el registro (se ha quedado como estaba)');
}

async function inTransaction(work, failMessage) {
  await client.query('BEGIN');
  try {
    await work();
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error(`${failMessage}: ${error.message}`);
    process.exit(1);
  }
}

function readOldMigration(name) {
  const path = `${LAST_OLD_COMMIT}:src/server/prisma/migrations/${name}/migration.sql`;
  const result = spawnSync('git', ['show', path], { encoding: 'utf8' });
  if (result.status !== 0) {
    console.error(`No se ha podido leer ${path} de git (¿has hecho git pull de backend?): ${result.stderr.trim()}`);
    process.exit(1);
  }
  return result.stdout;
}

function sha256(content) {
  return createHash('sha256').update(content).digest('hex');
}

// Lo que dice Prisma al terminar: al día, o con las migraciones posteriores a 0_init pendientes (las aplica db:migrate)
function printStatus() {
  spawnSync('npx', ['--no-install', 'prisma', 'migrate', 'status'], { stdio: 'inherit', shell: true });
}
