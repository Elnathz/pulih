import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

export const API_DOCS_PATH = 'docs';

// Swagger is for development and limited staging only (SETUP 2), so it is
// never mounted when NODE_ENV is production.
export function shouldServeApiDocs(nodeEnv: string | undefined): boolean {
  return nodeEnv !== 'production';
}

// Serves the UI at /docs and the JSON document at /docs-json.
export function createApiDocument(app: INestApplication) {
  const config = new DocumentBuilder()
    .setTitle('Pulih API')
    .setDescription('REST API Pulih. Kontrak lengkap ada di docs/TDD.md bagian 6.')
    .setVersion('v1')
    .addBearerAuth()
    .build();

  return SwaggerModule.createDocument(app, config);
}

export function setupApiDocs(app: INestApplication): void {
  SwaggerModule.setup(API_DOCS_PATH, app, () => createApiDocument(app));
}
