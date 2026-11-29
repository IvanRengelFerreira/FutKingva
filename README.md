# FutKingva

## Participantes

- Ivan Rafael Rengel Ferreira
- Angel Martin Trejo
- Carlota Ruiz Campesino

## Ejecutar con Docker

Lo único que hace falta es **Docker Desktop** (instalado y abierto). Desde la carpeta del repositorio:

1. Crea el archivo `.env` a partir del ejemplo y pon una clave larga y aleatoria en `SESSION_SECRET`:

   ```powershell
   Copy-Item .env.example .env
   ```

2. Construye y arranca todo:

   ```powershell
   docker compose up --build -d
   ```

   La primera vez tarda unos minutos: construye la imagen, crea la base de datos, carga los datos de fútbol de
   ejemplo y crea las cuentas de prueba.

3. Abre <http://localhost:3000>.

Cuentas de prueba (botones «Acceso rápido de prueba» en Acceso): `usuario@futkingva.es`, `editor@futkingva.es` y
`admin@futkingva.es`, con la contraseña `futkingva2026`.

| Comando                       | Qué hace                                                        |
| ----------------------------- | --------------------------------------------------------------- |
| `docker compose ps`           | Estado de los contenedores (`app` y `db` deben salir «healthy»). |
| `docker compose logs -f app`  | Mensajes del servidor.                                          |
| `docker compose down`         | Lo para todo (los datos se conservan).                          |
| `docker compose down -v`      | Lo para y **borra la base de datos** (la próxima vez sale de cero). |

Qué levanta `docker-compose.yml`: `db` (PostgreSQL 17) → `migrate` (crea las tablas) → `data` (carga los datos de
fútbol si la base de datos está vacía) → `seed` (cuentas de prueba y artículos) → `app` (la API, el tiempo real y
la web compilada, en el mismo puerto).

## Desarrollo

Para programar (servidor con recarga y web con Vite), sigue la guía de [`src/server/README.md`](src/server/README.md).
