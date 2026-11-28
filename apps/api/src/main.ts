import { existsSync } from 'node:fs';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { configureApp } from './app.setup.js';
import { setupApiDocs, shouldServeApiDocs } from './docs/api-docs.js';

// Local development reads apps/api/.env. Production has no .env file, its
// variables come from the container env_file. Existing variables are never
// overwritten. Replaced by @nestjs/config with validation in WBS 1.7.
if (existsSync('.env')) {
  process.loadEnvFile('.env');
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  configureApp(app);
  if (shouldServeApiDocs(process.env.NODE_ENV)) {
    setupApiDocs(app);
  }
  // 0.0.0.0 so the API is reachable inside the production container.
  // Only Caddy exposes ports publicly (TDD 2.5).
  await app.listen(Number(process.env.PORT ?? 3001), '0.0.0.0');
}
await bootstrap();
