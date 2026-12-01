import { ConflictException, ForbiddenException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { Client } from 'pg';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../src/modules/database/prisma.service.js';
import { InterventionService } from '../src/modules/intervention/intervention.service.js';

const directUrl = process.env.WBS25_TEST_DIRECT_URL;
const runtimeUrl = process.env.WBS25_TEST_RUNTIME_URL;

function localTestUrl(value: string | undefined, username: string): URL {
  const url = new URL(value ?? '');
  if (
    url.protocol !== 'postgresql:' ||
    url.hostname !== '127.0.0.1' ||
    !url.port ||
    url.pathname !== '/pulih_wbs25_test' ||
    url.username !== username ||
    url.search ||
    url.hash
  ) {
    throw new Error(
      'Jeda tests require an isolated local PostgreSQL test database.',
    );
  }
  return url;
}

describe.skipIf(!directUrl && !runtimeUrl)('Jeda database behaviors', () => {
  let postgres: Client;
  const db = new PrismaService();
  const intervention = new InterventionService(db);
  let roleId: string;

  beforeAll(async () => {
    const direct = localTestUrl(directUrl, 'postgres');
    const runtime = localTestUrl(runtimeUrl, 'pulih_runtime');
    if (direct.host !== runtime.host)
      throw new Error('Test connections must match.');
    postgres = new Client({ connectionString: direct.href });
    await postgres.connect();
    await postgres.query(
      "INSERT INTO pulih_private.roles (id,code,label) VALUES ($1,'USER','Test user') ON CONFLICT (code) DO NOTHING",
      [randomUUID()],
    );
    const {
      rows: [role],
    } = await postgres.query<{ id: string }>(
      "SELECT id FROM pulih_private.roles WHERE code = 'USER'",
    );
    roleId = role.id;
    vi.stubEnv('DATABASE_URL', runtime.href);
  });

  afterAll(async () => {
    await db.onModuleDestroy();
    await postgres?.end();
    vi.unstubAllEnvs();
  });

  async function seedUser(withInterventionConsent: boolean) {
    const authUserId = randomUUID();
    const profileId = randomUUID();
    await postgres.query('INSERT INTO auth.users (id) VALUES ($1)', [
      authUserId,
    ]);
    await postgres.query(
      "INSERT INTO pulih_private.profiles (id,auth_user_id,username,timezone,adult_confirmed_at,status,locale,created_at,updated_at) VALUES ($1,$2,$3,'Asia/Jakarta',now(),'ACTIVE','id',now(),now())",
      [profileId, authUserId, `u_${profileId.slice(0, 8)}`],
    );
    await postgres.query(
      'INSERT INTO pulih_private.user_roles (user_id,role_id) VALUES ($1,$2)',
      [profileId, roleId],
    );
    const purposes = withInterventionConsent
      ? ['terms', 'privacy', 'intervention']
      : ['terms', 'privacy'];
    for (const purpose of purposes) {
      await postgres.query(
        'INSERT INTO pulih_private.consents (id,user_id,purpose,version,granted_at) VALUES ($1,$2,$3,$4,now())',
        [randomUUID(), profileId, purpose, 'v1'],
      );
    }
    return { authUserId, profileId };
  }

  it('seeds all five approved trigger templates and blocks runtime writes to templates', async () => {
    const list = await intervention.listTemplates({});
    expect(list).toHaveLength(5);
    expect(list.map((item) => item.triggerCode).sort()).toEqual([
      'BOREDOM',
      'MONEY_STRESS',
      'OTHER',
      'PEER_INVITATION',
      'STRESS',
    ]);

    const runtimeClient = new Client({ connectionString: runtimeUrl });
    await runtimeClient.connect();
    try {
      await expect(
        runtimeClient.query(
          "DELETE FROM pulih_private.intervention_templates WHERE trigger_code = 'OTHER'",
        ),
      ).rejects.toThrow();
    } finally {
      await runtimeClient.end();
    }
  });

  it('requires active intervention consent and enforces idempotency and ownership', async () => {
    const noConsent = await seedUser(false);
    const withConsent = await seedUser(true);
    const [template] = await intervention.listTemplates({
      trigger: 'MONEY_STRESS',
    });
    const key = randomUUID();

    await expect(
      intervention.createSession(
        {
          templateId: template.id,
          triggerCode: 'MONEY_STRESS',
          chosenActions: [template.steps[0].stepId],
        },
        {
          profileId: noConsent.profileId,
          authUserId: noConsent.authUserId,
          requestId: randomUUID(),
        },
        key,
      ),
    ).rejects.toThrow(ForbiddenException);

    const first = await intervention.createSession(
      {
        templateId: template.id,
        triggerCode: 'MONEY_STRESS',
        beforeLevel: 6,
        afterLevel: 3,
        chosenActions: [template.steps[0].stepId],
        readyForKarya: true,
        completed: true,
      },
      {
        profileId: withConsent.profileId,
        authUserId: withConsent.authUserId,
        requestId: randomUUID(),
      },
      key,
    );
    const retry = await intervention.createSession(
      {
        templateId: template.id,
        triggerCode: 'MONEY_STRESS',
        beforeLevel: 6,
        afterLevel: 3,
        chosenActions: [template.steps[0].stepId],
        readyForKarya: true,
        completed: true,
      },
      {
        profileId: withConsent.profileId,
        authUserId: withConsent.authUserId,
        requestId: randomUUID(),
      },
      key,
    );
    expect(retry.id).toBe(first.id);

    await expect(
      intervention.createSession(
        {
          templateId: template.id,
          triggerCode: 'MONEY_STRESS',
          beforeLevel: 9,
          afterLevel: 9,
          chosenActions: [],
        },
        {
          profileId: withConsent.profileId,
          authUserId: withConsent.authUserId,
          requestId: randomUUID(),
        },
        key,
      ),
    ).rejects.toThrow(ConflictException);

    const ownList = await intervention.listSessions(withConsent.profileId, {});
    const otherList = await intervention.listSessions(noConsent.profileId, {});
    expect(ownList.data).toHaveLength(1);
    expect(otherList.data).toHaveLength(0);
  });
});
