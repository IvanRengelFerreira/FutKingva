# Servidor de FutKingva — puesta en marcha

Guía paso a paso para **desarrollar**: el servidor con `npm run dev`, la web con Vite y la base de datos en Docker.
Todos los comandos son para **PowerShell** (Windows).

> ¿Solo quieres ver la aplicación funcionando? Con Docker basta un comando: mira el
> [README de la raíz](../../README.md#ejecutar-con-docker).

## Qué necesitas

- **Node.js 22.18 o superior.** Compruébalo con `node -v`.
- **Docker Desktop** instalado y **abierto**.

Los datos de fútbol vienen en el repositorio (`db/football-data.dump`): no hace falta pedírselos a nadie.

## ¿Ya tenías la base de datos de antes del 28/11/2026?

El 28/11 las 6 migraciones se unificaron en una sola (`prisma/migrations/0_init`). Tu base de datos tiene
registradas las 6 antiguas y hay que decirle a Prisma que ahora existe `0_init` en su lugar. **Los datos no se tocan.**
Una sola vez, dentro de `src/server`:

```powershell
git pull
npm install
npm run db:baseline
npm run db:migrate
npm run db:generate
```

`db:baseline` termina mostrando el estado de las migraciones (puede decir que falta alguna posterior a `0_init`:
la aplica el `db:migrate` de después, que acaba con **`All migrations have been successfully applied`** o
**`No pending migrations to apply`**). Si dice que el registro «no es el esperado», no ha cambiado nada: avisa a Ivan. ⚠ No ejecutes `migrate dev` ni `migrate reset` antes de esto: propondrían
borrar la base de datos.

## Primera vez

### 1. Bajar la rama `backend`

Desde la carpeta del repositorio:

```powershell
git fetch
git switch backend
git pull
```

### 2. Arrancar la base de datos

Desde la carpeta del repositorio:

```powershell
docker compose up -d --wait db
```

El comando termina cuando la base de datos está lista (`Container futkingva-db Healthy`).

### 3. Crear el archivo `.env`

```powershell
cd src/server
Copy-Item .env.example .env   # Windows (PowerShell); en macOS / Linux: cp .env.example .env
```

Genera la clave de las sesiones con este comando y pega el resultado en `.env`, detrás de `SESSION_SECRET=`:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Si el puerto 3000 ya lo usa otra aplicación, abre `.env` y cambia `PORT=3000` por otro (por ejemplo `PORT=3100`).

### 4. Instalar las dependencias

Dentro de `src/server` (instala también el CLI de Prisma, en la versión exacta del proyecto):

```powershell
npm install
```

### 5. Crear las tablas y el cliente de Prisma

Dentro de `src/server`:

```powershell
npm run db:migrate
npm run db:generate
```

`db:migrate` crea las 28 tablas vacías (`0_init`) y aplica las migraciones posteriores. `db:generate` crea el cliente de Prisma
en `generated/` (no está en git).

### 6. Cargar los datos de fútbol

Dentro de `src/server`:

```powershell
npm run db:load-data
```

Carga equipos, jugadores, partidos, clasificaciones y árbitros de todas las temporadas desde
`db/football-data.dump` (tarda un minuto). Solo carga si la base de datos no tiene equipos, así que repetirlo no
duplica nada.

### 7. Crear las cuentas de prueba y los artículos

Dentro de `src/server`:

```powershell
npm run seed:demo
npm run seed:articles
```

Crea `usuario@futkingva.es`, `editor@futkingva.es` y `admin@futkingva.es` (contraseña `futkingva2026`), que son
las que usan los botones «Acceso rápido de prueba» de la página de Acceso, y los 10 artículos de ejemplo.
Se puede repetir sin problema:

- `seed:demo` vuelve a poner a las tres cuentas su contraseña de demo y su rol, y las desbloquea.
- `seed:articles` no hace nada si ya hay artículos (no pisa lo editado). Para volver a los de ejemplo:
  `npm run seed:articles -- --reset`.

### 8. Arrancar el servidor

Dentro de `src/server`:

```powershell
npm run dev
```

Abre <http://localhost:3000/api/health> (o el puerto que pusieras). Tiene que salir `"status":"ok"`.

### 9. Arrancar la web

En **otra** terminal, desde la carpeta del repositorio:

```powershell
cd src/client
npm install
npm run dev
```

### 10. Probar el tiempo real (opcional)

Los avisos en directo van por Socket.IO, en el mismo puerto que la API. Vite lo reenvía con el mismo proxy que `/api`.

1. Entra con `usuario@futkingva.es` y sigue a un equipo (★ en su ficha).
2. En otra ventana (o en privado), entra con `admin@futkingva.es` y ve a **Panel de administración › Simulador de partidos**.
3. Empieza un partido de ese equipo y pulsa **Gol**. Al usuario le sale el aviso emergente y la campana se marca; el marcador de **Inicio** cambia para todos.
4. Al terminar, el partido sale de «Partidos en juego». Los partidos simulados **nunca** cuentan en la clasificación, los resultados ni las estadísticas. **Borrar** lo quita del panel.

Cada minuto simulado dura `SIMULATOR_TICK_MS` milisegundos (3000 si no se pone en el `.env`).

## Cada día

1. Abrir Docker Desktop (la base de datos arranca sola; si no, `docker compose up -d --wait db`).
2. `npm run dev` en `src/server`.
3. `npm run dev` en `src/client`.

Después de un `git pull`, si ha llegado una migración nueva (carpeta nueva en `prisma/migrations/`), ejecuta en
`src/server`:

```powershell
npm run db:migrate
npm run db:generate
```

## Comandos de la base de datos

| Comando                     | Qué hace                                                                  |
| --------------------------- | ------------------------------------------------------------------------- |
| `npm run db:migrate`        | Aplica las migraciones pendientes (`prisma migrate deploy`).              |
| `npm run db:generate`       | Genera el cliente de Prisma en `generated/`.                              |
| `npm run db:load-data`      | Carga los datos de fútbol de `db/football-data.dump` si la BD está vacía. |
| `npm run db:baseline`       | Una vez: pasa una BD de antes del 28/11 a `0_init` (no toca los datos).   |
| `npx prisma migrate status` | Dice si la BD está al día.                                                |

## Si algo falla

| Mensaje                                                                     | Solución                                                     |
| --------------------------------------------------------------------------- | ------------------------------------------------------------ |
| `Falta el cliente de Prisma`                                                | `npm run db:generate`                                        |
| `Falta la variable de entorno DATABASE_URL` o `SESSION_SECRET`              | Paso 3                                                       |
| `/api/health` responde `SERVICE_UNAVAILABLE` (503)                          | Docker Desktop cerrado o la BD parada → paso 2               |
| `EADDRINUSE` (puerto ocupado) o `/api/health` muestra otra web              | Otra aplicación usa ese puerto → cambia `PORT=` en `.env`    |
| `migrate status` dice que hay migraciones que no están en local             | Tu BD es de antes del 28/11 → `npm run db:baseline` (arriba) |
| `migrate status` dice que falta alguna migración                            | `npm run db:migrate`                                         |
| La web sale sin equipos ni jugadores                                        | Paso 6                                                       |
| «Faltan las cuentas de prueba» al pulsar Usuario / Editor / Admin en Acceso | Paso 7                                                       |

## Empezar de cero

⚠️ **Borra todos los datos de tu base de datos y no se puede deshacer.** Desde la carpeta del repositorio:

```powershell
docker compose down -v
docker compose up -d --wait db
```

Y repetir los pasos 5, 6 y 7.

## Datos de fútbol

### El volcado (`db/football-data.dump`)

Datos reales de LaLiga de la 2012/13 a la 2026/27 (congelados el 28/11/2026), solo de las 13 tablas de fútbol
(`competitions`, `seasons`, `teams`, `season_teams`, `players`, `referees`, `matches`, `match_events`,
`appearances`, `player_season_stats`, `referee_season_stats`, `standings` y `sync_runs`). No lleva nada personal
(usuarios, favoritos, denuncias…) ni partidos del simulador. Lo carga `db/load-data.sh` (servicio `data` de Docker
o `npm run db:load-data`) **solo si la BD no tiene equipos**, en una sola transacción.

Regenerarlo solo cuando cambien los datos de verdad (cada versión pesa unos 4 MB en el historial de git). Antes,
comprobar que no hay partidos del simulador (`SELECT count(*) FROM matches WHERE is_simulated` → 0). Desde la raíz
del repositorio:

```powershell
docker exec futkingva-db pg_dump -U futkingva -d futkingva -Fc -Z 9 --data-only `
  -t public.competitions -t public.seasons -t public.teams -t public.season_teams -t public.players `
  -t public.referees -t public.matches -t public.match_events -t public.appearances `
  -t public.player_season_stats -t public.referee_season_stats -t public.standings -t public.sync_runs `
  -f /tmp/football-data.dump
docker cp futkingva-db:/tmp/football-data.dump src/server/db/football-data.dump
docker exec futkingva-db rm /tmp/football-data.dump
```

`db:baseline` saca las migraciones antiguas que falten del commit `7d3b511` de `backend`: esa historia no se debe
aplastar (squash) al pasar `backend` a `main`.

### Cómo se actualizan (`sync/`)

| Qué                                                                                                     | De dónde                               | Cuándo                                                                    |
| ------------------------------------------------------------------------------------------------------- | -------------------------------------- | ------------------------------------------------------------------------- |
| Partidos, marcadores y clasificación                                                                    | football-data.org (`FOOTBALL_ORG_API`) | Solo, cada `SYNC_INTERVAL_MINUTES` (10), y con el botón de Administración |
| Goleadores de la temporada                                                                              | football-data.org                      | Solo, una vez por hora, y con el botón de Administración                  |
| Apariciones y valoraciones por partido, estadísticas avanzadas (xG, % de pase, pases clave…) y árbitros | FotMob (sin clave) + FBref en Kaggle   | Solo, una vez al día (`FOTMOB_SYNC_HOURS`, 24), temporada actual          |
| Dorsales y retratos                                                                                     | FotMob                                 | A mano                                                                    |

Lo automático está en `sync/scheduler.js` (football-data) y `sync/fotmobDaily.js` (FotMob): cada ejecución queda en
`sync_runs`, y si un proveedor falla no se toca lo guardado y se reintenta más tarde.

A mano, desde `src/server` (cada uno tiene su versión `:dry`, que no escribe nada):

| Comando                      | Qué importa                                                              |
| ---------------------------- | ------------------------------------------------------------------------ |
| `npm run import:appearances` | Apariciones y valoraciones de los partidos nuevos (`--force` los repite) |
| `npm run import:stats`       | Estadísticas de temporada de los jugadores                               |
| `npm run import:referees`    | Árbitros, tarjetas y estadísticas arbitrales                             |
| `npm run import:shirts`      | Dorsales                                                                 |
| `npm run import:photos`      | Retratos que faltan (solo si FotMob tiene una foto real)                 |

Por defecto, la temporada actual; `node sync/<importador>.js --season=2025` o `--all-seasons` para otras.

Reglas que cumplen todos:

- **Nunca pisan una corrección de un editor** (columnas marcadas `EDITOR` en `player_season_stats.field_sources`,
  desde Actualizar datos).
- En temporadas pasadas conservan partidos, minutos, goles, asistencias y tarjetas de Transfermarkt y solo rellenan
  lo que falta (xG, % de pase, pases clave, tiros a puerta y valoración).
- Los clubes se enlazan por `fd_id` o `tm_id` (nunca por `id`) y los jugadores por `fm_id`, o por nombre normalizado
  dentro de su club (con alias y año de nacimiento para los homónimos). Si no hay coincidencia segura, se omite: no se
  crean jugadores duplicados.

## Añadir rutas o cambiar las tablas

Antes de programar, lee **[CONVENCIONES.md](CONVENCIONES.md)**: dónde va cada archivo, el formato del JSON, los
errores, cómo proteger una ruta y cómo hacer una migración.
