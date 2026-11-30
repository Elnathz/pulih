import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { NestFactory } from '@nestjs/core';
import openapiTS, { astToString } from 'openapi-typescript';
import { AppModule } from '../dist/app.module.js';
import { configureApp } from '../dist/app.setup.js';
import { createApiDocument } from '../dist/docs/api-docs.js';

const app = await NestFactory.create(AppModule, { logger: false });
try {
  configureApp(app);
  const output = astToString(await openapiTS(createApiDocument(app)));
  const target = fileURLToPath(new URL('../../../packages/contracts/src/generated.ts', import.meta.url));
  if (process.argv.includes('--check')) {
    if (await readFile(target, 'utf8') !== output) throw new Error('OpenAPI contracts are out of date');
  } else {
    await writeFile(target, output);
  }
} finally {
  await app.close();
}
