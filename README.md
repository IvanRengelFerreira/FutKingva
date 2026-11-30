<p align="center">
  <img src="src/client/assets/favicon.svg" alt="Logo de FutKingva: hexágono blanco con balón y corona dorada" width="120">
</p>

# FutKingva

**FutKingva** («Football Stats») es una web de estadísticas de fútbol para quien quiere entender los datos de cada
partido y no solo ver resultados. Reúne en un solo sitio los equipos, jugadores, clasificaciones y árbitros de LaLiga
(de la temporada 2012/13 a la actual), y deja que cada usuario los explore, los compare y guarde lo que le interesa.

Proyecto de la asignatura **Sistemas Web I** (Grado en Ingeniería de Sistemas de Información, 4.º curso).

## Participantes

- Ivan Rafael Rengel Ferreira
- Angel Martin Trejo
- Carlota Ruiz Campesino

## Qué se puede hacer

| Quién                  | Qué puede hacer                                                                                                                                                                                                                                                                                          |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Visitante**          | Consultar Inicio (partidos en juego, resultados, clasificación rápida), equipos, jugadores, clasificaciones, árbitros y análisis; buscar por nombre; escribir desde Contacto; registrarse.                                                                                                               |
| **Usuario registrado** | Todo lo anterior y además: seguir equipos y jugadores (favoritos), comparar de 2 a 4 jugadores y guardar la comparativa, montar su equipo ideal, guardar artículos, reportar un artículo, editar su perfil y recibir avisos en directo (goles, inicio y final de los partidos de los equipos que sigue). |
| **Editor**             | Publicar, programar y editar sus análisis (panel de editor) y corregir los datos de los jugadores.                                                                                                                                                                                                       |
| **Administrador**      | Gestionar usuarios (rol, bloqueo, baja), moderar los artículos reportados (aceptar un reporte oculta el artículo; la pestaña «Ocultos» deja volver a publicarlo), leer los mensajes de Contacto, lanzar la sincronización de datos y simular partidos en directo para la demo.                           |

Páginas (20): Inicio · Equipos y jugadores · Ficha de equipo · Ficha de jugador · Clasificaciones · Árbitros · Ficha de
árbitro · Análisis · Artículo · Comparador · Mi equipo ideal · Mi perfil · Búsqueda · Acceso · Sobre nosotros ·
Contacto · Panel de editor · Editor de artículo · Actualizar datos · Administración.

Los datos son reales: salen de [football-data.org](https://www.football-data.org) (partidos, clasificación y
goleadores) y de FotMob (estadísticas avanzadas, valoraciones, árbitros y retratos). Con un token de football-data,
el servidor actualiza los partidos y la clasificación cada pocos minutos; lo de FotMob lo importa una vez al día
(no necesita clave). Por ahora solo hay datos de LaLiga: las demás ligas salen como «Próximamente».

## Arquitectura

| Capa           | Tecnología                                                                              |
| -------------- | --------------------------------------------------------------------------------------- |
| Web (cliente)  | React 19 + Vite, React Router (HashRouter), CSS propio (sin frameworks de estilos)      |
| API (servidor) | Node.js 22 + Express 5, patrón MVC ligero (rutas → controladores → Prisma)              |
| Base de datos  | PostgreSQL 17 con Prisma 7 (esquema y migraciones en `src/server/prisma`)               |
| Sesión         | Cookie `HttpOnly` con `express-session`, guardada en PostgreSQL; contraseñas con scrypt |
| Tiempo real    | Socket.IO (avisos, marcadores y clasificación en directo)                               |
| Validación     | Las mismas reglas en cliente y servidor (`src/shared/validation`)                       |
| Despliegue     | Docker (una imagen con la API y la web compilada) y GitHub Actions → AWS EC2            |

```
src/
├── client/   Web React: views/ (una carpeta por página), components/, services/ (llamadas a la API), context/
├── server/   API Express: routes/, controllers/, middleware/, realtime/ (Socket.IO), sync/ (fuentes de datos),
│             prisma/ (esquema y migración), seed/ (cuentas de demo y artículos)
└── shared/   Código común a los dos lados: validación de formularios, posiciones, países, búsqueda
docs/         Documentación de las entregas (PDF, sitemap y wireframes)
```

Normas del código y de la API: [`src/server/CONVENCIONES.md`](src/server/CONVENCIONES.md).

## Ejecutar con Docker

Lo único que hace falta es **Docker Desktop** (instalado y abierto). Desde la carpeta del repositorio:

1. Crea el archivo `.env` a partir del ejemplo:

   ```powershell
   Copy-Item .env.example .env      # Windows (PowerShell)
   ```

   ```bash
   cp .env.example .env             # macOS / Linux
   ```

   Y pon en `SESSION_SECRET` una clave larga y aleatoria. Para generarla:

   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

   Sin ella, `docker compose` no arranca y avisa de que falta.

2. Construye y arranca todo:

   ```bash
   docker compose up --build -d
   ```

   La primera vez tarda unos minutos: construye la imagen, crea la base de datos, carga los datos de fútbol de
   ejemplo y crea las cuentas de prueba.

3. Abre <http://localhost:3000>.

Cuentas de prueba (botones «Acceso rápido de prueba» en Acceso): `usuario@futkingva.es`, `editor@futkingva.es` y
`admin@futkingva.es`, con la contraseña `futkingva2026`. Son públicas a propósito, para la demo: el panel de
administración no deja bloquearlas ni borrarlas.

| Comando                      | Qué hace                                                            |
| ---------------------------- | ------------------------------------------------------------------- |
| `docker compose ps`          | Estado de los contenedores (`app` y `db` deben salir «healthy»).    |
| `docker compose logs -f app` | Mensajes del servidor.                                              |
| `docker compose down`        | Lo para todo (los datos se conservan).                              |
| `docker compose down -v`     | Lo para y **borra la base de datos** (la próxima vez sale de cero). |

Qué levanta `docker-compose.yml`: `db` (PostgreSQL 17) → `migrate` (crea las tablas) → `data` (carga los datos de
fútbol si la base de datos está vacía) → `seed` (cuentas de prueba y, si no hay ninguno, los artículos de ejemplo) →
`app` (la API, el tiempo real y la web compilada, en el mismo puerto).

### Variables del `.env`

| Variable                | Para qué                                                                                                                                                         | Por defecto |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| `SESSION_SECRET`        | **Obligatoria.** Firma la cookie de sesión.                                                                                                                      | —           |
| `APP_PORT`              | Puerto de la web en tu ordenador.                                                                                                                                | `3000`      |
| `DB_PORT`               | Puerto de PostgreSQL en tu ordenador (solo se abre en `127.0.0.1`). Cámbialo si ya tienes otro PostgreSQL.                                                       | `5432`      |
| `FOOTBALL_ORG_API`      | Token de football-data.org (gratis). Con él, los datos se actualizan solos y funcionan los botones de sincronización. Sin él, la web usa los datos que ya tiene. | vacío       |
| `SYNC_INTERVAL_MINUTES` | Minutos entre sincronizaciones automáticas (`0` la apaga).                                                                                                       | `10`        |
| `FOTMOB_SYNC_HOURS`     | Horas entre importaciones de FotMob (estadísticas avanzadas, valoraciones y árbitros de la temporada actual; `0` la apaga).                                      | `24`        |
| `SIMULATOR_TICK_MS`     | Milisegundos que dura cada minuto de un partido simulado (Administración).                                                                                       | `3000`      |

### Si algo falla

- **«port is already allocated»**: otro programa usa el puerto. Cambia `APP_PORT` (web) o `DB_PORT` (base de
  datos) en el `.env`.
- **«required variable SESSION_SECRET is missing»**: falta la clave en el `.env` (paso 1).
- **La web carga pero no hay datos**: mira `docker compose logs data`; con `docker compose down -v` y otra vez
  `up` se carga de cero.

## Desarrollo

Para programar con recarga al guardar (servidor con `node --watch` y web con Vite), con PostgreSQL en Docker, sigue
la guía de [`src/server/README.md`](src/server/README.md). En resumen: Node.js ≥ 22.18, `npm install` en
`src/server` y en `src/client`, `docker compose up -d db`, `npm run db:migrate` y `npm run db:load-data` en
`src/server`, y después `npm run dev` en los dos.

Antes de subir cambios: `npm run lint` y `npm run format:check` en `src/client` y en `src/server` (los mismos
comandos que pasa la CI).

## Despliegue

La rama `main` se despliega sola en una instancia **AWS EC2** (Learner Lab) con GitHub Actions:

1. `ci.yml`: lint, Prettier, compilación de la web y del servidor, y `docker build`.
2. `deploy.yml`: compila la imagen, la sube a GitHub Container Registry y, por SSH, arranca en la instancia
   `docker-compose.yml` + `docker-compose.prod.yml` (web en el puerto 80, base de datos sin abrir al exterior).

Para preparar una instancia nueva:

- Docker y el plugin Compose (≥ 2.24), con el usuario en el grupo `docker`.
- El repositorio clonado en `~/FutKingva` con su **`.env`** (como mínimo `SESSION_SECRET`; si se quieren datos al
  día, también `FOOTBALL_ORG_API`). El workflow no lo crea: sin él, el despliegue falla avisando de que falta.
- Grupo de seguridad con los puertos 22 y 80 abiertos.
- Secretos del repositorio en GitHub: `EC2_HOST`, `EC2_USER` y `EC2_SSH_KEY`.

## Documentación

En [`docs/`](docs): el documento de presentación (requisitos funcionales y casos de uso) y el sitemap y los
wireframes de la aplicación.
