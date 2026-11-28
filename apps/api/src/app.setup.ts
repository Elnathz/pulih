import type { INestApplication } from '@nestjs/common';

export const API_PREFIX = 'api/v1';

// Only origins listed explicitly are allowed. No wildcard, so a missing
// CORS_ORIGINS value means cross-origin calls are rejected rather than opened up.
export function parseCorsOrigins(raw: string | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);
}

// Shared by main.ts and the e2e tests so both run the same HTTP setup.
export function configureApp(app: INestApplication): void {
  app.setGlobalPrefix(API_PREFIX);
  app.enableCors({ origin: parseCorsOrigins(process.env.CORS_ORIGINS) });
}
