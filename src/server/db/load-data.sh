#!/bin/sh
# Carga los datos de fútbol de ejemplo (football-data.dump) en una BD recién migrada.
# Lo ejecuta el servicio «data» de docker-compose.yml (imagen postgres:17-alpine, que trae pg_restore):
#
#   docker compose run --rm --no-deps data      (BD de desarrollo ya migrada: npm run db:load-data)
#   docker compose up                           (lo lanza solo, después de la migración)
#
# Solo carga si la tabla teams está vacía: no duplica nada si se vuelve a lanzar.
# Usuarios y artículos no van en el volcado: salen de los seeds (seed:demo y seed:articles).
set -eu

teams=$(psql -tAc 'SELECT count(*) FROM teams')
if [ "$teams" != "0" ]; then
  echo "La BD ya tiene datos de fútbol ($teams equipos): no se carga nada."
  exit 0
fi

echo "Cargando los datos de fútbol (puede tardar un minuto)…"
# --disable-triggers: competitions y seasons se apuntan entre sí, así que las claves ajenas se comprueban al final.
# --single-transaction: o se carga todo o nada (una carga a medias dejaría equipos y la siguiente vez no se cargaría)
pg_restore --data-only --disable-triggers --single-transaction --no-owner -d "$PGDATABASE" /data/football-data.dump
echo "Datos cargados: $(psql -tAc 'SELECT count(*) FROM players') jugadores y $(psql -tAc 'SELECT count(*) FROM matches') partidos."
