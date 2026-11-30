import { Client } from 'pg';
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

// This suite is opt-in because it connects to a configured development database.
describe.skipIf(process.env.WBS17_DATABASE_TEST !== '1')('database foundation', () => {
  let client: Client;

  beforeAll(async () => {
    process.loadEnvFile('.env');
    if (!process.env.DIRECT_URL) throw new Error('DIRECT_URL is required');
    if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required');
    client = new Client({ connectionString: process.env.DIRECT_URL });
    await client.connect();
    const runtime = new Client({ connectionString: process.env.DATABASE_URL });
    await runtime.connect();
    try {
      const identitySql = "SELECT id FROM pulih_private.roles WHERE code = 'USER'";
      const directIdentity = await client.query<{ id: string }>(identitySql);
      const runtimeIdentity = await runtime.query<{ id: string }>(identitySql);
      if (directIdentity.rowCount !== 1 || runtimeIdentity.rows[0]?.id !== directIdentity.rows[0]?.id) {
        throw new Error('Runtime and migration connections must target the same seeded database');
      }
    } finally {
      await runtime.end();
    }
  });

  afterAll(async () => {
    await client?.end();
  });

  it('provides the five private foundation tables', async () => {
    const result = await client.query<{ present: boolean }>(`
      SELECT to_regclass('pulih_private.' || name) IS NOT NULL AS present
      FROM unnest(ARRAY['profiles', 'roles', 'user_roles', 'consents', 'audit_logs']) AS name
    `);
    expect(result.rows.map((row) => row.present)).toEqual([true, true, true, true, true]);
  });

  it('denies direct access to anonymous and authenticated roles', async () => {
    const result = await client.query<{ allowed: boolean }>(`
      SELECT has_schema_privilege(role_name, 'pulih_private', 'USAGE') AS allowed
      FROM unnest(ARRAY['anon', 'authenticated']) AS role_name
    `);
    expect(result.rows.map((row) => row.allowed)).toEqual([false, false]);
  });

  it('rejects usernames that differ only in capitalization', async () => {
    const firstId = randomUUID();
    const secondId = randomUUID();
    const username = `test_${randomUUID().slice(0, 8)}`;
    await client.query('BEGIN');
    try {
      await client.query('INSERT INTO auth.users (id) VALUES ($1), ($2)', [firstId, secondId]);
      const sql = `INSERT INTO pulih_private.profiles
        (id, auth_user_id, username, timezone, status, locale, updated_at)
        VALUES ($1, $2, $3, 'Asia/Jakarta', 'ACTIVE', 'id', now())`;
      await client.query(sql, [randomUUID(), firstId, username]);
      await expect(client.query(sql, [randomUUID(), secondId, username.toUpperCase()]))
        .rejects.toMatchObject({ code: '23505' });
    } finally {
      await client.query('ROLLBACK');
    }
  });

  it('rejects duplicate profile identities and unknown auth users', async () => {
    const authId = randomUUID();
    await client.query('BEGIN');
    try {
      await client.query('INSERT INTO auth.users (id) VALUES ($1)', [authId]);
      const sql = `INSERT INTO pulih_private.profiles
        (id, auth_user_id, username, timezone, status, locale, updated_at)
        VALUES ($1, $2, $3, 'Asia/Jakarta', 'ACTIVE', 'id', now())`;
      await client.query(sql, [randomUUID(), authId, `u_${randomUUID().slice(0, 8)}`]);
      await client.query('SAVEPOINT duplicate_identity');
      await expect(client.query(sql, [randomUUID(), authId, `u_${randomUUID().slice(0, 8)}`]))
        .rejects.toMatchObject({ code: '23505' });
      await client.query('ROLLBACK TO SAVEPOINT duplicate_identity');
      await expect(client.query(sql, [randomUUID(), randomUUID(), `u_${randomUUID().slice(0, 8)}`]))
        .rejects.toMatchObject({ code: '23503' });
    } finally {
      await client.query('ROLLBACK');
    }
  });

  it('prevents runtime from updating or deleting audit records', async () => {
    const result = await client.query<{ can_update: boolean; can_delete: boolean }>(`
      SELECT has_table_privilege('pulih_runtime', 'pulih_private.audit_logs', 'UPDATE') AS can_update,
             has_table_privilege('pulih_runtime', 'pulih_private.audit_logs', 'DELETE') AS can_delete
    `);
    expect(result.rows[0]).toEqual({ can_update: false, can_delete: false });
    const runtime = new Client({ connectionString: process.env.DATABASE_URL });
    await runtime.connect();
    try {
      await expect(runtime.query('UPDATE pulih_private.audit_logs SET action = action WHERE false'))
        .rejects.toMatchObject({ code: '42501' });
      await expect(runtime.query('DELETE FROM pulih_private.audit_logs WHERE false'))
        .rejects.toMatchObject({ code: '42501' });
      await expect(runtime.query('TRUNCATE pulih_private.audit_logs'))
        .rejects.toMatchObject({ code: '42501' });
    } finally {
      await runtime.end();
    }
  });

  it('prevents runtime from deleting profiles directly', async () => {
    const runtime = new Client({ connectionString: process.env.DATABASE_URL });
    await runtime.connect();
    try {
      await expect(runtime.query('DELETE FROM pulih_private.profiles WHERE false'))
        .rejects.toMatchObject({ code: '42501' });
    } finally {
      await runtime.end();
    }
  });

  it('allows consent revocation without rewriting or deleting history', async () => {
    const runtime = new Client({ connectionString: process.env.DATABASE_URL });
    await runtime.connect();
    try {
      await runtime.query('UPDATE pulih_private.consents SET revoked_at = now() WHERE false');
      await expect(runtime.query("UPDATE pulih_private.consents SET purpose = 'other' WHERE false"))
        .rejects.toMatchObject({ code: '42501' });
      await expect(runtime.query('DELETE FROM pulih_private.consents WHERE false'))
        .rejects.toMatchObject({ code: '42501' });
    } finally {
      await runtime.end();
    }
  });

  it('permits only one active consent per user and purpose across versions', async () => {
    const authId = randomUUID();
    const profileId = randomUUID();
    const purpose = `test_${randomUUID()}`;
    await client.query('BEGIN');
    try {
      await client.query('INSERT INTO auth.users (id) VALUES ($1)', [authId]);
      await client.query(
        `INSERT INTO pulih_private.profiles
          (id, auth_user_id, username, timezone, status, locale, updated_at)
         VALUES ($1, $2, $3, 'Asia/Jakarta', 'ACTIVE', 'id', now())`,
        [profileId, authId, `u_${randomUUID().slice(0, 8)}`],
      );
      const sql = `INSERT INTO pulih_private.consents (id, user_id, purpose, version, granted_at)
        VALUES ($1, $2, $3, $4, now())`;
      await client.query(sql, [randomUUID(), profileId, purpose, '1.0']);
      await expect(client.query(sql, [randomUUID(), profileId, purpose, '2.0']))
        .rejects.toMatchObject({ code: '23505' });
    } finally {
      await client.query('ROLLBACK');
    }
  });

  it('exposes the five seeded roles to the runtime connection', async () => {
    const sql = `
      SELECT id, code FROM pulih_private.roles
      WHERE code IN ('USER', 'PARTNER', 'PROFESSIONAL', 'MODERATOR', 'ADMIN')
      ORDER BY code`;
    const migrationRoles = await client.query<{ id: string; code: string }>(sql);
    expect(migrationRoles.rows.map((row) => row.code))
      .toEqual(['ADMIN', 'MODERATOR', 'PARTNER', 'PROFESSIONAL', 'USER']);
    const runtime = new Client({ connectionString: process.env.DATABASE_URL });
    await runtime.connect();
    try {
      const runtimeRoles = await runtime.query<{ id: string; code: string }>(sql);
      expect(runtimeRoles.rows).toEqual(migrationRoles.rows);
    } finally {
      await runtime.end();
    }
  });
});
