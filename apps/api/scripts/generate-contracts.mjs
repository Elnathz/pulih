import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { NestFactory } from '@nestjs/core';
import openapiTS, { astToString } from 'openapi-typescript';
import { AppModule } from '../dist/app.module.js';
import { configureApp } from '../dist/app.setup.js';
import { createApiDocument } from '../dist/docs/api-docs.js';
import { createPostmanCollection } from '../dist/docs/postman-collection.js';

async function writeApiDocs(document) {
  const directory = new URL('../../../docs/api/', import.meta.url);
  const collection = createPostmanCollection(document);
  await mkdir(directory, { recursive: true });
  await Promise.all([
    writeFile(new URL('openapi.json', directory), JSON.stringify(document, null, 2) + '\n'),
    writeFile(new URL('pulih.postman_collection.json', directory), JSON.stringify(collection, null, 2) + '\n'),
  ]);
}

async function writeContracts(document) {
  const output = astToString(await openapiTS(document));
  const target = fileURLToPath(new URL('../../../packages/contracts/src/generated.ts', import.meta.url));
  if (process.argv.includes('--check')) {
    if (await readFile(target, 'utf8') !== output) throw new Error('OpenAPI contracts are out of date');
  } else {
    await writeFile(target, output);
  }
}

const app = await NestFactory.create(AppModule, { logger: false });
try {
  configureApp(app);
  const document = createApiDocument(app);
  if (process.argv.includes('--export-api')) {
    await writeApiDocs(document);
  } else {
    await writeContracts(document);
  }
} finally {
  await app.close();
}
