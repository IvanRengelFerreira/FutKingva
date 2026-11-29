# `src/server/db` — datos de ejemplo y utilidades de la base de datos

| Archivo              | Qué es                                                                                                |
| -------------------- | ----------------------------------------------------------------------------------------------------- |
| `football-data.dump` | Volcado **solo de datos** de las tablas de fútbol (formato `pg_dump -Fc`, unos 4 MB).                 |
| `load-data.sh`       | Lo carga en una BD recién migrada, solo si no tiene equipos. Lo ejecuta el servicio `data` de Docker. |
| `baseline.js`        | `npm run db:baseline`: pasa una BD de antes del 28/11/2026 a la migración única `0_init`.             |

## Qué lleva el volcado

Las 13 tablas de fútbol, con datos reales de LaLiga (de la 2012/13 a la 2026/27, congelados el 28/11/2026):
`competitions`, `seasons`, `teams`, `season_teams`, `players`, `referees`, `matches`, `match_events`,
`appearances`, `player_season_stats`, `referee_season_stats`, `standings` y `sync_runs`.

**No lleva nada personal**: ni usuarios, ni sesiones, ni favoritos, comparativas, equipos ideales, avisos,
mensajes de contacto o denuncias. Las cuentas de demo y los artículos salen de los seeds
(`npm run seed:demo` y `npm run seed:articles`). Tampoco lleva partidos del simulador.

## Cargarlo

- **Aplicación en Docker** (`docker compose up`): se carga solo, después de la migración.
- **Desarrollo** (BD de `docker compose up -d db` ya migrada): `npm run db:load-data` desde `src/server`.

Usa `pg_restore --data-only --disable-triggers --single-transaction` (o todo o nada): `competitions` y `seasons` se apuntan entre sí, así que las
claves ajenas no se pueden comprobar tabla a tabla.

## Regenerarlo (solo si cambian los datos de verdad)

Cada versión del volcado se queda para siempre en el historial de git (4 MB cada una): regenerarlo solo cuando
haga falta (p. ej. al cerrar la temporada para la entrega). Desde la raíz del repositorio, con la BD de
desarrollo arrancada y al día:

```powershell
docker exec futkingva-db pg_dump -U futkingva -d futkingva -Fc -Z 9 --data-only `
  -t public.competitions -t public.seasons -t public.teams -t public.season_teams -t public.players `
  -t public.referees -t public.matches -t public.match_events -t public.appearances `
  -t public.player_season_stats -t public.referee_season_stats -t public.standings -t public.sync_runs `
  -f /tmp/football-data.dump
docker cp futkingva-db:/tmp/football-data.dump src/server/db/football-data.dump
docker exec futkingva-db rm /tmp/football-data.dump
```

Antes, comprobar que no hay partidos del simulador (`SELECT count(*) FROM matches WHERE is_simulated` → 0).

## Nota para `db:baseline`

Si una BD solo tiene registradas las primeras migraciones antiguas, `db:baseline` saca las que faltan del commit
`7d3b511` de la rama `backend`. Por eso esa historia no se debe aplastar (squash) al pasar `backend` a `main`.
