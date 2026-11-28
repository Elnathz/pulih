import { existsSync } from 'node:fs';
import { defineConfig } from 'prisma/config';

// The Prisma CLI does not read .env by itself, so load it for local runs.
if (existsSync('.env')) {
  process.loadEnvFile('.env');
}

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  // CLI commands (migrate, studio) use the direct or session connection.
  // The running API uses the pooled DATABASE_URL through the pg adapter.
  // Read with process.env instead of env() so `prisma generate` still works
  // on machines and CI runners that have no database configured.
  datasource: {
    url: process.env.DIRECT_URL,
  },
});
