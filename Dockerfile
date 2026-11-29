# FutKingva · imagen de la aplicación: la API (Express), el tiempo real (Socket.IO) y la web ya compilada,
# todo en un contenedor y en el mismo puerto. La base de datos va en su propio contenedor (docker-compose.yml).
#
#   docker compose up --build        (desde la raíz del repositorio; ver README.md)
#
# Dos etapas: la primera compila la web con Vite y la segunda solo lleva el servidor y esa web compilada.
# Las dependencias se instalan dentro de la imagen (Linux): nunca se copia node_modules de Windows.

# --- 1. Web (React + Vite) ---------------------------------------------------------------
FROM node:22-alpine AS client
WORKDIR /app/src/client
COPY src/client/package.json src/client/package-lock.json ./
RUN npm ci
COPY src/client/ ./
COPY src/shared/ ../shared/
RUN npm run build

# --- 2. Servidor (Node + Prisma) ---------------------------------------------------------
FROM node:22-alpine
ENV NODE_ENV=production
WORKDIR /app/src/server
COPY src/server/package.json src/server/package-lock.json ./
# Sin las de desarrollo (ESLint, Prettier). El CLI de Prisma sí va: lo usa el servicio «migrate».
RUN npm ci --omit=dev
COPY src/server/ ./
COPY src/shared/ ../shared/
# Cliente de Prisma (src/server/generated, no está en git). Node ≥ 22.18 lo ejecuta sin compilar.
RUN npx prisma generate
COPY --from=client /app/src/client/dist ../client/dist

USER node
EXPOSE 3000
CMD ["node", "server.js"]
