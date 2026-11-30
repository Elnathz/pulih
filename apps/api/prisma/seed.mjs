import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import pg from 'pg';

if (existsSync('.env')) process.loadEnvFile('.env');
if (!process.env.DIRECT_URL) throw new Error('DIRECT_URL is required');

const roles = [
  ['USER', 'User'],
  ['PARTNER', 'Partner'],
  ['PROFESSIONAL', 'Professional'],
  ['MODERATOR', 'Moderator'],
  ['ADMIN', 'Admin'],
];
const client = new pg.Client({ connectionString: process.env.DIRECT_URL });

try {
  await client.connect();
  await client.query('BEGIN');
  for (const [code, label] of roles) {
    await client.query(
      'INSERT INTO pulih_private.roles (id, code, label) VALUES ($1, $2, $3) ON CONFLICT (code) DO NOTHING',
      [randomUUID(), code, label],
    );
  }
  await client.query('COMMIT');
  console.log('Account roles seeded.');
} catch (error) {
  await client.query('ROLLBACK').catch(() => {});
  console.error(`Seed failed (${error.code ?? 'unknown'}).`);
  process.exitCode = 1;
} finally {
  await client.end().catch(() => {});
}
