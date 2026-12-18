import { randomUUID } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';
import pg from 'pg';
import { assertDevelopmentDatabasePair } from '../test/helpers/dev-db-guard.ts';
import { encryptDebtCreditorAlias } from '../src/modules/finance/finance-crypto.ts';
import {
  computeTargetHash,
  encryptReportField,
  normalizeReportTarget,
} from '../src/modules/reporting/reporting-rules.ts';

const accounts = [
  ['budi', 'uat_budi', 'USER'],
  ['sari', 'uat_sari', 'USER'],
  ['mitra', 'uat_mitra_aksara', 'PARTNER'],
  ['professional', 'uat_professional', 'PROFESSIONAL'],
  ['admin1', 'uat_admin_raka', 'ADMIN'],
  ['admin2', 'uat_admin_tara', 'ADMIN'],
];

class SeedError extends Error {}

function readConfig() {
  if (process.env.NODE_ENV === 'production' || process.env.ALLOW_DEV_DEMO_SEED !== '1') {
    throw new SeedError('Set ALLOW_DEV_DEMO_SEED=1 in a development environment.');
  }
  let directUrl;
  try {
    ({ directUrl } = assertDevelopmentDatabasePair({
      databaseUrl: process.env.DATABASE_URL,
      directUrl: process.env.DIRECT_URL,
    }));
  } catch {
    throw new SeedError('DATABASE_URL and DIRECT_URL must both identify pulih-development.');
  }
  const supabaseUrl = 'https://lbxwayciquyjskufsyjv.supabase.co';
  const configuredUrl = process.env.SUPABASE_URL?.trim().replace(/\/$/, '');
  if (configuredUrl !== supabaseUrl) {
    throw new SeedError('SUPABASE_URL must identify pulih-development.');
  }
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const password = process.env.DEMO_ACCOUNT_PASSWORD;
  if (!key || !password || password.length < 12) {
    throw new SeedError('Set SUPABASE_SERVICE_ROLE_KEY and DEMO_ACCOUNT_PASSWORD (at least 12 characters).');
  }
  let versions;
  try {
    versions = JSON.parse(process.env.CONSENT_CURRENT_VERSIONS || '{}');
  } catch {
    throw new SeedError('CONSENT_CURRENT_VERSIONS must be valid JSON.');
  }
  const consents = ['terms', 'privacy'].map((purpose) => {
    const entry = versions?.[purpose];
    const version = typeof entry === 'string' ? entry : entry?.version;
    if (typeof version !== 'string' || !version.trim()) {
      throw new SeedError(`Set the current ${purpose} version in CONSENT_CURRENT_VERSIONS.`);
    }
    return [purpose, version];
  });
  const intervention = versions?.intervention;
  const interventionVersion = typeof intervention === 'string' ? intervention : intervention?.version;
  return { directUrl, supabaseUrl, key, password, consents, interventionVersion };
}

async function listAuthUsers(admin, emails) {
  const found = new Map();
  let page = 1;
  while (page && found.size < emails.size) {
    const { data, error } = await admin.listUsers({ page, perPage: 100 });
    if (error) throw new SeedError('Could not list Supabase dev Auth users.');
    for (const user of data.users) {
      const email = user.email?.toLowerCase();
      if (emails.has(email)) found.set(email, user);
    }
    page = data.nextPage ? page + 1 : null;
  }
  return found;
}

async function seedAccount(db, admin, config, account, existingUser) {
  const { email, username, role } = account;
  const { rows } = await db.query(
    `SELECT id, auth_user_id, username, status
       FROM pulih_private.profiles
      WHERE auth_user_id = $1 OR lower(username) = lower($2)
      FOR UPDATE`,
    [existingUser?.id ?? null, username],
  );
  const [profile] = rows;
  const wrongProfile = profile && (
    profile.auth_user_id !== existingUser?.id ||
    profile.username !== username ||
    profile.status !== 'ACTIVE'
  );
  if (rows.length > 1 || wrongProfile) {
    throw new SeedError(`Existing UAT profile needs review for ${email}.`);
  }
  if (
    existingUser && (
      !existingUser.email_confirmed_at ||
      (!profile && existingUser.app_metadata?.pulih_seed !== 'dev-demo')
    )
  ) {
    throw new SeedError(`Existing Auth account needs review for ${email}.`);
  }

  if (profile) {
    const expectedRoles = role === 'USER' ? ['USER'] : ['USER', role];
    const { rowCount } = await db.query(
      `SELECT 1 FROM pulih_private.user_roles ur
       JOIN pulih_private.roles r ON r.id = ur.role_id
       WHERE ur.user_id = $1 AND r.code = ANY($2)`,
      [profile.id, expectedRoles],
    );
    if (rowCount !== expectedRoles.length) {
      throw new SeedError(`Existing UAT roles need review for ${email}.`);
    }
    return profile.id;
  }

  let user = existingUser;
  if (!user) {
    const { data, error } = await admin.createUser({
      email,
      password: config.password,
      email_confirm: true,
      app_metadata: { pulih_seed: 'dev-demo' },
    });
    if (error || !data.user) throw new SeedError(`Could not create Auth account ${email}.`);
    user = data.user;
  }

  const profileId = randomUUID();
  await db.query(
    `INSERT INTO pulih_private.profiles
       (id, auth_user_id, username, timezone, adult_confirmed_at, status, locale, updated_at)
     VALUES ($1, $2, $3, 'Asia/Jakarta', now(), 'ACTIVE', 'id-ID', now())`,
    [profileId, user.id, username],
  );
  // These newly created identities represent consenting fictional adults in UAT.
  for (const [purpose, version] of config.consents) {
    await db.query(
      `INSERT INTO pulih_private.consents (id, user_id, purpose, version, granted_at)
       VALUES ($1, $2, $3, $4, now())`,
      [randomUUID(), profileId, purpose, version],
    );
  }
  await db.query(
    `INSERT INTO pulih_private.user_roles (user_id, role_id)
     SELECT $1, id FROM pulih_private.roles WHERE code IN ('USER', $2)
     ON CONFLICT DO NOTHING`,
    [profileId, role],
  );
  return profileId;
}

async function seedPrivateFixtures(db, budiId, interventionVersion) {
  if (interventionVersion) {
    // Add consent only for the fictional demo profile with no prior decision.
    await db.query(
      `INSERT INTO pulih_private.consents (id, user_id, purpose, version, granted_at)
       SELECT $1, $2, 'intervention', $3, now() - interval '8 days'
       WHERE NOT EXISTS (
         SELECT 1 FROM pulih_private.consents WHERE user_id = $2 AND purpose = 'intervention'
       ) ON CONFLICT DO NOTHING`,
      ['f1390007-0000-4000-8000-000000000001', budiId, interventionVersion],
    );
    await db.query(
      `INSERT INTO pulih_private.intervention_sessions
         (id, user_id, template_id, trigger_code, before_level, after_level, chosen_actions,
          consent_id, completed_at, created_at)
       SELECT fixture.id::uuid, $1, t.id, t.trigger_code, fixture.before_level, fixture.after_level,
              jsonb_build_array(t.steps_json->0->>'stepId'), c.id,
              now() - fixture.age * interval '1 day', now() - fixture.age * interval '1 day'
       FROM (VALUES
         ('f1390007-0000-4000-8000-000000000002', 'STRESS', 6, 3, 3),
         ('f1390007-0000-4000-8000-000000000003', 'BOREDOM', 5, 2, 1)
       ) AS fixture(id, trigger, before_level, after_level, age)
       JOIN pulih_private.intervention_templates t ON t.trigger_code::text = fixture.trigger AND t.status = 'APPROVED'
       JOIN pulih_private.consents c ON c.id = 'f1390007-0000-4000-8000-000000000001'
        AND c.user_id = $1 AND c.version = $2 AND c.revoked_at IS NULL
       ON CONFLICT (id) DO NOTHING`,
      [budiId, interventionVersion],
    );
  }

  if (process.env.APP_ENCRYPTION_KEY) {
    const debtId = 'f1390004-0000-4000-8000-000000000008';
    await db.query(
      `INSERT INTO pulih_private.debts
         (id, user_id, creditor_alias_ciphertext, initial_amount_idr, outstanding_idr, due_on, updated_at)
       VALUES ($1, $2, $3, 900000, 650000, current_date + 14, now())
       ON CONFLICT (id) DO NOTHING`,
      [debtId, budiId, encryptDebtCreditorAlias('Cicilan perlengkapan demo', budiId, debtId)],
    );
  }

  if (process.env.APP_ENCRYPTION_KEY && process.env.REPORT_HMAC_KEY) {
    const targets = [
      ['f1390008-0000-4000-8000-000000000001', 'https://laporan-uat-satu.example/'],
      ['f1390008-0000-4000-8000-000000000002', 'https://laporan-uat-dua.example/'],
    ];
    for (const [id, target] of targets) {
      await db.query(
        `INSERT INTO pulih_private.gambling_reports
           (id, reporter_id, category, platform, target_ciphertext, target_hash,
            description_ciphertext, observed_at, updated_at)
         VALUES ($1, $2, 'SITE_URL', 'Situs web (Demo)', $3, $4, $5, now() - interval '1 day', now())
         ON CONFLICT (id) DO NOTHING`,
        [id, budiId, encryptReportField('target', target, id),
          computeTargetHash('SITE_URL', normalizeReportTarget('SITE_URL', target)),
          encryptReportField('description', 'Laporan fiktif untuk mencoba alur Pulih.', id)],
      );
    }
  }
}

async function run(config) {
  const karyaListings = readFileSync(new URL('./dev-karya-listings.sql', import.meta.url), 'utf8');
  const fixtures = readFileSync(new URL('./dev-demo-fixtures.sql', import.meta.url), 'utf8');
  const { auth: { admin } } = createClient(config.supabaseUrl, config.key, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  });
  const db = new pg.Client({ connectionString: config.directUrl.toString(), connectionTimeoutMillis: 10_000 });
  const accountList = accounts.map(([name, username, role]) => ({
    name, username, role, email: `uat.${name}@pulih-uat.example.com`,
  }));
  try {
    await db.connect();
    await db.query('BEGIN');
    await db.query("SELECT pg_advisory_xact_lock(hashtext('pulih-dev-demo'))");
    const roleCodes = [...new Set(accounts.map(([, , role]) => role))];
    const { rowCount } = await db.query(
      'SELECT code FROM pulih_private.roles WHERE code = ANY($1)',
      [roleCodes],
    );
    if (rowCount !== roleCodes.length) throw new SeedError('Run db:seed for the base roles first.');
    const users = await listAuthUsers(admin, new Set(accountList.map(({ email }) => email)));
    const profiles = {};
    for (const account of accountList) {
      profiles[account.name] = await seedAccount(db, admin, config, account, users.get(account.email));
    }
    await db.query("SELECT set_config('pulih.demo_profiles', $1, true)", [JSON.stringify(profiles)]);
    await db.query(karyaListings);
    await db.query(fixtures);
    await seedPrivateFixtures(db, profiles.budi, config.interventionVersion);
    await db.query('COMMIT');
    console.log(`Supabase dev demo ready for ${accountList.length} accounts.`);
  } finally {
    // Closing the connection rolls back any unfinished transaction.
    await db.end();
  }
}

try {
  if (existsSync('.env')) process.loadEnvFile('.env');
  const config = readConfig();
  await run(config);
} catch (error) {
  // Driver and JSON errors may include connection strings or input values.
  if (error instanceof SeedError) {
    console.error(error.message);
  } else {
    const code = typeof error?.code === 'string' && /^[A-Z0-9]{5}$/.test(error.code)
      ? ` (${error.code})`
      : '';
    console.error(`Demo seed failed${code}. Check the dev connection, account settings and migrations.`);
  }
  process.exitCode = 1;
}
