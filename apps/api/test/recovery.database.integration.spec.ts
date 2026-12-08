import {
  ConflictException,
  ForbiddenException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { Client } from 'pg';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../src/modules/database/prisma.service.js';
import { RecoveryService } from '../src/modules/recovery/recovery.service.js';

const directUrl = process.env.WBS23_TEST_DIRECT_URL;
const runtimeUrl = process.env.WBS23_TEST_RUNTIME_URL;

function localTestUrl(value: string | undefined, username: string): URL {
  const url = new URL(value ?? '');
  if (
    url.protocol !== 'postgresql:' ||
    url.hostname !== '127.0.0.1' ||
    !url.port ||
    url.pathname !== '/pulih_wbs23_test' ||
    url.username !== username ||
    url.search ||
    url.hash
  ) {
    throw new Error(
      'Nyala tests require an isolated local PostgreSQL test database.',
    );
  }
  return url;
}

describe.skipIf(!directUrl && !runtimeUrl)('Nyala database behaviors', () => {
  let postgres: Client;
  const db = new PrismaService();
  const recovery = new RecoveryService(db);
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
    vi.stubEnv('APP_ENCRYPTION_KEY', Buffer.alloc(32, 9).toString('base64'));
    vi.stubEnv('KEY_VERSION', '1');
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-01T17:30:00Z'));
  });

  afterAll(async () => {
    await db.onModuleDestroy();
    await postgres?.end();
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  async function user() {
    const profileId = randomUUID();
    const authUserId = randomUUID();
    await postgres.query('INSERT INTO auth.users (id) VALUES ($1)', [
      authUserId,
    ]);
    await postgres.query(
      `INSERT INTO pulih_private.profiles (id,auth_user_id,username,timezone,adult_confirmed_at,status,locale,updated_at)
        VALUES ($1,$2,$3,'Asia/Jakarta',now(),'ACTIVE','id',now())`,
      [profileId, authUserId, 'nyala_' + profileId.slice(0, 8)],
    );
    await postgres.query(
      'INSERT INTO pulih_private.user_roles (user_id,role_id) VALUES ($1,$2)',
      [profileId, roleId],
    );
    await postgres.query(
      `INSERT INTO pulih_private.consents (id,user_id,purpose,version,granted_at)
        VALUES ($1,$3,'terms','synthetic',now()),($2,$3,'privacy','synthetic',now())`,
      [randomUUID(), randomUUID(), profileId],
    );
    return { profileId, authUserId, requestId: randomUUID() };
  }

  it('serializes a new check-in and preserves private notes, audit and idempotency', async () => {
    const owner = await user();
    const other = await user();
    const note = 'Catatan uji sintetis';
    const input = { gamblingStatus: 'NO' as const, revision: 0, note };
    const key = randomUUID();
    const outcomes = await Promise.allSettled([
      recovery.save('2026-12-02', input, owner, key),
      recovery.save('2026-12-02', input, owner, key),
    ]);
    expect(
      outcomes.every(
        (item) => item.status === 'fulfilled' && item.value.revision === 1,
      ),
    ).toBe(true);
    await expect(
      recovery.save('2026-12-02', { ...input, note: 'Berbeda' }, owner, key),
    ).rejects.toBeInstanceOf(ConflictException);
    await expect(
      recovery.save('2026-12-02', input, owner, randomUUID()),
    ).rejects.toBeInstanceOf(ConflictException);
    const stored = await db
      .getClient()
      .dailyCheckin.findMany({ where: { userId: owner.profileId } });
    expect(stored).toHaveLength(1);
    expect(stored[0].noteCiphertext).not.toContain(note);
    expect(
      (await recovery.list(owner.profileId, '2026-12-01', '2026-12-02'))[0]
        ?.note,
    ).toBe(note);
    expect(
      await recovery.list(other.profileId, '2026-12-01', '2026-12-02'),
    ).toEqual([]);
    const audit = await db.getClient().auditLog.findMany({
      where: { actorId: owner.profileId, entityType: 'daily_checkin' },
    });
    expect(audit).toHaveLength(1);
    expect(audit[0]?.metadata).toEqual({ revision: 1 });
    expect(
      (await recovery.summary(owner.profileId, 'Asia/Jakarta')).milestones,
    ).toEqual([
      expect.objectContaining({
        code: 'FIRST_CHECKIN',
        threshold: 1,
        label: 'Check-in pertama',
        unlockedAt: expect.any(String),
      }),
    ]);
    await expect(
      recovery.save(
        '2026-12-02',
        input,
        { ...owner, authUserId: other.authUserId },
        randomUUID(),
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('keeps two streaks separate, preserves milestones and rejects dates outside the local window', async () => {
    const actor = await user();
    const key = () => randomUUID();
    const no = { gamblingStatus: 'NO' as const, revision: 0 };
    await expect(
      recovery.save('2026-12-03', no, actor, key()),
    ).rejects.toBeInstanceOf(UnprocessableEntityException);
    await expect(
      recovery.save('2026-11-24', no, actor, key()),
    ).rejects.toBeInstanceOf(UnprocessableEntityException);
    await recovery.save('2026-11-25', no, actor, key());
    await recovery.save('2026-11-28', no, actor, key());
    await recovery.save('2026-11-29', no, actor, key());
    await recovery.save(
      '2026-11-30',
      { gamblingStatus: 'SKIP', revision: 0 },
      actor,
      key(),
    );
    const provisional = await recovery.save('2026-12-01', no, actor, key());
    expect(provisional).toMatchObject({
      localToday: '2026-12-02',
      asOfDate: '2026-12-01',
      todayProvisional: true,
      checkinStreak: 4,
      confirmedNoStreak: 1,
      totalCheckins: 5,
      confirmedNoDays: 4,
      skippedDays: 1,
      emptyDays: 2,
    });
    await recovery.save('2026-11-27', no, actor, key());
    const earned = await recovery.save('2026-11-26', no, actor, key());
    expect(earned.milestones.map((item) => item.code)).toEqual([
      'FIRST_CHECKIN',
      'CHECKIN_7',
    ]);
    expect(earned.checkinStreak).toBe(7);
    const correction = await recovery.save(
      '2026-12-01',
      { gamblingStatus: 'YES', revision: 1 },
      actor,
      key(),
    );
    expect(correction).toMatchObject({
      revision: 2,
      checkinStreak: 7,
      confirmedNoStreak: 0,
    });
    expect(correction.milestones.map((item) => item.code)).toEqual([
      'FIRST_CHECKIN',
      'CHECKIN_7',
    ]);
    await postgres.query(
      "UPDATE pulih_private.profiles SET timezone='Asia/Singapore' WHERE id=$1",
      [actor.profileId],
    );
    await recovery.save(
      '2026-12-01',
      { gamblingStatus: 'NO', revision: 2 },
      actor,
      key(),
    );
    expect(
      (await recovery.list(actor.profileId, '2026-12-01', '2026-12-01'))[0]
        ?.timezoneAtEntry,
    ).toBe('Asia/Jakarta');
    await postgres.query(
      "UPDATE pulih_private.consents SET revoked_at=now() WHERE user_id=$1 AND purpose='terms'",
      [actor.profileId],
    );
    await expect(
      recovery.save('2026-12-02', no, actor, key()),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('requires a refetch before retrying a check-in that was corrected by another session', async () => {
    const actor = await user();
    const date = '2026-12-02';
    const original = { gamblingStatus: 'NO' as const, revision: 0 };
    const originalKey = randomUUID();
    await recovery.save(date, original, actor, originalKey);
    await recovery.save(
      date,
      { gamblingStatus: 'YES', revision: 1 },
      actor,
      randomUUID(),
    );
    await expect(
      recovery.save(date, original, actor, originalKey),
    ).rejects.toBeInstanceOf(ConflictException);
    expect((await recovery.list(actor.profileId, date, date))[0]).toMatchObject(
      { gamblingStatus: 'YES', revision: 2 },
    );
  });

  it('accepts only one of two concurrent corrections to the same revision', async () => {
    const actor = await user();
    const date = '2026-12-02';
    await recovery.save(
      date,
      { gamblingStatus: 'NO', revision: 0 },
      actor,
      randomUUID(),
    );

    const statuses = ['YES', 'SKIP'] as const;
    const results = await Promise.allSettled(
      statuses.map((gamblingStatus) =>
        recovery.save(
          date,
          { gamblingStatus, revision: 1 },
          actor,
          randomUUID(),
        ),
      ),
    );
    const winner = results.findIndex((result) => result.status === 'fulfilled');
    expect(winner).toBeGreaterThanOrEqual(0);
    expect(results[winner]).toMatchObject({
      status: 'fulfilled',
      value: { revision: 2 },
    });
    expect(results[1 - winner]).toMatchObject({
      status: 'rejected',
      reason: expect.any(ConflictException),
    });
    expect(await recovery.list(actor.profileId, date, date)).toMatchObject([
      { gamblingStatus: statuses[winner], revision: 2 },
    ]);
    const audits = await db.getClient().auditLog.findMany({
      where: { actorId: actor.profileId, action: 'checkin_updated' },
    });
    expect(audits.map(({ metadata }) => metadata)).toEqual([{ revision: 2 }]);
  });

  it('restricts table access and keeps recorded milestones append-only for runtime', async () => {
    const rows = (
      await postgres.query(`SELECT
      has_table_privilege('anon','pulih_private.daily_checkins','SELECT') AS anon_read,
      has_table_privilege('authenticated','pulih_private.daily_checkins','SELECT') AS auth_read,
      has_table_privilege('pulih_runtime','pulih_private.user_milestones','DELETE') AS runtime_delete,
      has_table_privilege('pulih_runtime','pulih_private.user_milestones','UPDATE') AS runtime_update`)
    ).rows;
    expect(rows).toEqual([
      {
        anon_read: false,
        auth_read: false,
        runtime_delete: false,
        runtime_update: false,
      },
    ]);
  });
});
