import { Client } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const EXPECTED_DELETE_ALLOWED_TABLES = new Set([
  'bookmarks',
  'circle_members',
  'idempotency_keys',
  'job_skill_requirements',
  'payday_check_completions',
  'reactions',
  'user_blocks',
  'user_roles',
  'user_skills',
]);

const APPEND_ONLY_NO_UPDATE_TABLES = [
  'article_decision_reasons',
  'article_editors',
  'audit_logs',
  'intervention_sessions',
  'job_reviews',
  'job_status_events',
  'job_submission_files',
  'job_submissions',
  'moderation_actions',
  'report_evidences',
  'report_status_histories',
  'transaction_categories',
  'user_milestones',
] as const;

const IMMUTABLE_HISTORY_NO_DELETE_TABLES = [
  'appointments',
  'articles',
  'audit_logs',
  'availability_slots',
  'circles',
  'comments',
  'consents',
  'content_reports',
  'conversation_members',
  'conversations',
  'daily_checkins',
  'debt_payments',
  'debts',
  'financial_goals',
  'gambling_reports',
  'goal_allocations',
  'intervention_sessions',
  'job_assignments',
  'job_disputes',
  'job_payments',
  'job_reviews',
  'job_status_events',
  'job_submission_files',
  'job_submissions',
  'jobs',
  'messages',
  'messaging_outbox',
  'moderation_actions',
  'notifications',
  'partners',
  'payday_plan_items',
  'payday_plans',
  'posts',
  'professionals',
  'profiles',
  'report_evidences',
  'report_status_histories',
  'sanctions',
  'transactions',
  'user_milestones',
] as const;

// Opt-in real-DB security verification for WBS 6.1.1 (grants, schema isolation, append-only tables).
describe.skipIf(process.env.WBS61_SECURITY_DB_TEST !== '1')(
  'WBS 6.1.1 database privilege and isolation invariants',
  () => {
    let direct: Client;
    let runtime: Client;

    beforeAll(async () => {
      process.loadEnvFile('.env');
      if (!process.env.DIRECT_URL || !process.env.DATABASE_URL) {
        throw new Error('DIRECT_URL and DATABASE_URL are required');
      }
      direct = new Client({ connectionString: process.env.DIRECT_URL });
      runtime = new Client({ connectionString: process.env.DATABASE_URL });
      await Promise.all([direct.connect(), runtime.connect()]);
    }, 30000);

    afterAll(async () => {
      await Promise.all([direct?.end(), runtime?.end()]);
    });

    it('denies anon and authenticated roles schema usage and table privileges across all pulih_private tables', async () => {
      const schemaPriv = await direct.query<{ role_name: string; allowed: boolean }>(`
        SELECT role_name, has_schema_privilege(role_name, 'pulih_private', 'USAGE') AS allowed
        FROM unnest(ARRAY['anon', 'authenticated']) AS role_name
      `);
      expect(schemaPriv.rows.every((r) => r.allowed === false)).toBe(true);

      const tablePrivs = await direct.query<{
        table_name: string;
        anon_select: boolean;
        auth_select: boolean;
        anon_insert: boolean;
        auth_insert: boolean;
      }>(`
        SELECT
          c.relname AS table_name,
          has_table_privilege('anon', c.oid, 'SELECT') AS anon_select,
          has_table_privilege('authenticated', c.oid, 'SELECT') AS auth_select,
          has_table_privilege('anon', c.oid, 'INSERT') AS anon_insert,
          has_table_privilege('authenticated', c.oid, 'INSERT') AS auth_insert
        FROM pg_class c
        JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname = 'pulih_private' AND c.relkind = 'r'
        ORDER BY c.relname
      `);

      expect(tablePrivs.rows.length).toBeGreaterThanOrEqual(40);
      for (const row of tablePrivs.rows) {
        expect(row.anon_select, `${row.table_name} anon SELECT`).toBe(false);
        expect(row.auth_select, `${row.table_name} authenticated SELECT`).toBe(false);
        expect(row.anon_insert, `${row.table_name} anon INSERT`).toBe(false);
        expect(row.auth_insert, `${row.table_name} authenticated INSERT`).toBe(false);
      }
    });

    it('restricts DELETE on pulih_runtime strictly to explicit join/toggle/TTL tables', async () => {
      const deletePrivs = await direct.query<{
        table_name: string;
        rt_delete: boolean;
      }>(`
        SELECT
          c.relname AS table_name,
          has_table_privilege('pulih_runtime', c.oid, 'DELETE') AS rt_delete
        FROM pg_class c
        JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname = 'pulih_private' AND c.relkind = 'r'
        ORDER BY c.relname
      `);

      const deleteAllowed = deletePrivs.rows
        .filter((r) => r.rt_delete)
        .map((r) => r.table_name);
      for (const name of deleteAllowed) {
        expect(
          EXPECTED_DELETE_ALLOWED_TABLES.has(name),
          `Unexpected DELETE grant on pulih_private.${name}`,
        ).toBe(true);
      }

      for (const name of IMMUTABLE_HISTORY_NO_DELETE_TABLES) {
        await expect(
          runtime.query(`DELETE FROM pulih_private.${name} WHERE false`),
          `DELETE must fail on pulih_private.${name}`,
        ).rejects.toMatchObject({ code: '42501' });
      }
    }, 30000);

    it('enforces append-only no-UPDATE grants for pulih_runtime on audit, review, submission, and event tables', async () => {
      for (const name of APPEND_ONLY_NO_UPDATE_TABLES) {
        const priv = await direct.query<{ can_update: boolean }>(
          `SELECT has_table_privilege('pulih_runtime', $1, 'UPDATE') AS can_update`,
          [`pulih_private.${name}`],
        );
        expect(priv.rows[0]?.can_update, `UPDATE on ${name}`).toBe(false);
      }
    }, 30000);

    it('keeps pulih_private tables protected against TRUNCATE by pulih_runtime', async () => {
      for (const name of ['audit_logs', 'transactions', 'debts', 'debt_payments', 'job_payments']) {
        await expect(
          runtime.query(`TRUNCATE pulih_private.${name}`),
        ).rejects.toMatchObject({ code: '42501' });
      }
    }, 30000);
  },
);
