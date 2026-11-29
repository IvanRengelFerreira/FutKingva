// Configuración de Prisma 7 (la leen los comandos `npx prisma ...` y `npm run db:*` lanzados desde src/server).
// Es un objeto simple con la forma de `defineConfig` de `prisma/config`.
// Prisma 7 no carga el .env por su cuenta → lo carga Node (process.loadEnvFile).
try {
  process.loadEnvFile('.env');
} catch {
  // Sin .env (p. ej. en Docker): DATABASE_URL tiene que venir del entorno.
}

export default {
  schema: 'prisma/schema.prisma',
  // Migraciones (Prisma Migrate): una sola, 0_init, con el esquema completo. Ver su cabecera.
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    url: process.env.DATABASE_URL,
  },
};
