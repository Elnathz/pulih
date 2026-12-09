import {
  ConflictException,
  ForbiddenException,
  HttpException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../database/prisma.service.js';
import type { StorageService } from '../karya/storage.service.js';
import { ReportingService } from './reporting.service.js';

interface StoredReport {
  id: string;
  reporterId: string | null;
  guestTokenHash: string | null;
  trackingEnabled: boolean;
  guestIdempotencyKey: string | null;
  guestRequestHash: string | null;
  category: 'SITE_URL' | 'SOCIAL_ACCOUNT' | 'PROMO_CONTENT' | 'BANK_OR_EWALLET_ACCOUNT';
  platform: string;
  targetCiphertext: string;
  targetHash: string;
  descriptionCiphertext: string | null;
  observedAt: Date;
  status:
    | 'SUBMITTED'
    | 'UNDER_REVIEW'
    | 'NEEDS_INFO'
    | 'READY_TO_REPORT'
    | 'FORWARDED'
    | 'EXTERNAL_UPDATE'
    | 'REJECTED';
  revision: number;
  forwardingChannel: 'ADUAN_KONTEN' | 'CEK_REKENING' | 'SELF_REPORTED_OFFICIAL' | null;
  officialReferenceCiphertext: string | null;
  createdAt: Date;
  updatedAt: Date;
}

interface StoredEvidence {
  id: string;
  reportId: string;
  objectKey: string;
  mime: string;
  sizeBytes: number;
  uploadedAt: Date;
}

interface StoredHistory {
  id: string;
  reportId: string;
  actorId: string | null;
  fromStatus: StoredReport['status'] | null;
  toStatus: StoredReport['status'];
  reasonCode: string;
  createdAt: Date;
}

function makeFakePrisma() {
  const reports = new Map<string, StoredReport>();
  const evidences: StoredEvidence[] = [];
  const histories: StoredHistory[] = [];
  const idempotency = new Map<string, { requestHash: string; resourceId: string }>();
  const auditLogs: Array<{ action: string; entityId: string; metadata: unknown }> = [];

  const hydrate = (report: StoredReport) => ({
    ...report,
    evidences: evidences.filter((e) => e.reportId === report.id),
    statusHistories: histories.filter((h) => h.reportId === report.id),
  });

  const client = {
    gamblingReport: {
      findFirst: vi.fn(async ({ where }: { where: Record<string, unknown> }) => {
        for (const r of reports.values()) {
          if (
            where.guestIdempotencyKey &&
            r.guestIdempotencyKey === where.guestIdempotencyKey
          ) {
            return hydrate(r);
          }
        }
        return null;
      }),
      findUnique: vi.fn(async ({ where }: { where: { id: string } }) => {
        const r = reports.get(where.id);
        return r ? hydrate(r) : null;
      }),
      findMany: vi.fn(
        async ({
          where,
          take,
        }: {
          where?: { reporterId?: string; status?: StoredReport['status'] };
          take?: number;
        }) => {
          let rows = [...reports.values()];
          if (where?.reporterId) {
            rows = rows.filter((r) => r.reporterId === where.reporterId);
          }
          if (where?.status) {
            rows = rows.filter((r) => r.status === where.status);
          }
          rows.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
          return rows.slice(0, take ?? 50).map(hydrate);
        },
      ),
      groupBy: vi.fn(async ({ where }: { where?: { targetHash?: { in: string[] } } }) => {
        const counts = new Map<string, number>();
        for (const r of reports.values()) {
          if (where?.targetHash?.in && !where.targetHash.in.includes(r.targetHash)) {
            continue;
          }
          counts.set(r.targetHash, (counts.get(r.targetHash) ?? 0) + 1);
        }
        return [...counts.entries()].map(([targetHash, count]) => ({
          targetHash,
          _count: { _all: count },
        }));
      }),
      create: vi.fn(async ({ data }: { data: StoredReport }) => {
        const now = new Date();
        const stored: StoredReport = {
          ...data,
          revision: data.revision ?? 1,
          status: data.status ?? 'SUBMITTED',
          forwardingChannel: data.forwardingChannel ?? null,
          officialReferenceCiphertext: data.officialReferenceCiphertext ?? null,
          createdAt: now,
          updatedAt: now,
        };
        reports.set(stored.id, stored);
        return stored;
      }),
      updateMany: vi.fn(
        async ({
          where,
          data,
        }: {
          where: { id: string; revision: number };
          data: Partial<StoredReport> & { revision?: { increment: number } };
        }) => {
          const existing = reports.get(where.id);
          if (!existing || existing.revision !== where.revision) {
            return { count: 0 };
          }
          const updated: StoredReport = {
            ...existing,
            ...data,
            revision: existing.revision + 1,
            updatedAt: new Date(),
          };
          reports.set(where.id, updated);
          return { count: 1 };
        },
      ),
    },
    reportEvidence: {
      createMany: vi.fn(async ({ data }: { data: StoredEvidence[] }) => {
        for (const item of data) {
          evidences.push({ ...item, uploadedAt: new Date() });
        }
        return { count: data.length };
      }),
      findFirst: vi.fn(
        async ({ where }: { where: { id: string; reportId: string } }) =>
          evidences.find(
            (e) => e.id === where.id && e.reportId === where.reportId,
          ) ?? null,
      ),
    },
    reportStatusHistory: {
      create: vi.fn(async ({ data }: { data: StoredHistory }) => {
        const stored = { ...data, createdAt: new Date() };
        histories.push(stored);
        return stored;
      }),
    },
    idempotencyKey: {
      findUnique: vi.fn(
        async ({
          where,
        }: {
          where: {
            userId_operation_key: {
              userId: string;
              operation: string;
              key: string;
            };
          };
        }) => {
          const k = where.userId_operation_key;
          return idempotency.get(`${k.userId}:${k.operation}:${k.key}`) ?? null;
        },
      ),
      create: vi.fn(
        async ({
          data,
        }: {
          data: {
            userId: string;
            operation: string;
            key: string;
            requestHash: string;
            resourceId: string;
          };
        }) => {
          idempotency.set(`${data.userId}:${data.operation}:${data.key}`, {
            requestHash: data.requestHash,
            resourceId: data.resourceId,
          });
          return data;
        },
      ),
    },
    auditLog: {
      create: vi.fn(
        async ({
          data,
        }: {
          data: { action: string; entityId: string; metadata: unknown };
        }) => {
          auditLogs.push(data);
          return data;
        },
      ),
    },
    $transaction: vi.fn(async (fn: (tx: unknown) => Promise<unknown>) => fn(client)),
  };

  return {
    prisma: { getClient: () => client } as unknown as PrismaService,
    reports,
    evidences,
    histories,
    auditLogs,
  };
}

function makeFakeStorage() {
  return {
    createSignedUploadUrl: vi.fn(async (objectKey: string) => ({
      objectKey,
      uploadUrl: 'https://storage.test/upload',
      token: 'tok-upload',
      expiresInSeconds: 120,
    })),
    createSignedDownloadUrl: vi.fn(async (objectKey: string) => ({
      objectKey,
      downloadUrl: 'https://storage.test/download',
      expiresInSeconds: 300,
    })),
    assertObjectValid: vi.fn(async (_key: string, opts: { expectedMime?: string }) => ({
      sizeBytes: 12345,
      mime: opts.expectedMime ?? 'image/png',
    })),
  } as unknown as StorageService;
}

describe('ReportingService (F08 Lapor Judol)', () => {
  const prevEncKey = process.env.APP_ENCRYPTION_KEY;
  const prevHmacKey = process.env.REPORT_HMAC_KEY;
  const prevKeyVersion = process.env.KEY_VERSION;

  const userA = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const userB = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  const modId = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
  const reqId = '99999999-9999-4999-8999-999999999999';

  beforeEach(() => {
    process.env.APP_ENCRYPTION_KEY = Buffer.alloc(32, 3).toString('base64');
    process.env.REPORT_HMAC_KEY = Buffer.alloc(32, 9).toString('base64');
    process.env.KEY_VERSION = '1';
  });

  afterEach(() => {
    if (prevEncKey === undefined) delete process.env.APP_ENCRYPTION_KEY;
    else process.env.APP_ENCRYPTION_KEY = prevEncKey;
    if (prevHmacKey === undefined) delete process.env.REPORT_HMAC_KEY;
    else process.env.REPORT_HMAC_KEY = prevHmacKey;
    if (prevKeyVersion === undefined) delete process.env.KEY_VERSION;
    else process.env.KEY_VERSION = prevKeyVersion;
  });

  it('creates a guest report, returns guestTrackingToken once, replays idempotently without token, and blocks evidence upload for guests', async () => {
    const { prisma, auditLogs } = makeFakePrisma();
    const storage = makeFakeStorage();
    const service = new ReportingService(prisma, storage);
    const key = '10000000-0000-4000-8000-000000000001';

    await expect(
      service.createReport(
        {
          category: 'SITE_URL',
          platform: 'Website',
          target: 'https://bandar-uji.test/promo',
          observedAt: '2026-12-09T02:00:00.000Z',
          evidences: [
            {
              objectKey: `reports/uploads/${userA}/bukti.png`,
              mime: 'image/png',
              sizeBytes: 1234,
            },
          ],
        },
        { actor: null, ip: '203.0.113.10', requestId: reqId },
        key,
      ),
    ).rejects.toThrow(UnprocessableEntityException);

    const created = await service.createReport(
      {
        category: 'SITE_URL',
        platform: 'Website',
        target: 'https://bandar-uji.test/promo?utm_source=x',
        description: 'Muncul di iklan pop-up',
        observedAt: '2026-12-09T02:00:00.000Z',
        enableTracking: true,
      },
      { actor: null, ip: '203.0.113.10', requestId: reqId },
      key,
    );

    expect(created.reporterType).toBe('GUEST');
    expect(created.guestTrackingToken).toBeTruthy();
    expect(created.targetDisplay).not.toMatch(/https?:\/\//i);
    expect(created.safeSummary).not.toMatch(/https?:\/\//i);
    expect(created.officialChannel.url).toBe('https://aduankonten.id/');
    expect(auditLogs).toHaveLength(1);
    expect(JSON.stringify(auditLogs[0])).not.toContain('bandar-uji');

    const replay = await service.createReport(
      {
        category: 'SITE_URL',
        platform: 'Website',
        target: 'https://bandar-uji.test/promo?utm_source=x',
        description: 'Muncul di iklan pop-up',
        observedAt: '2026-12-09T02:00:00.000Z',
        enableTracking: true,
      },
      { actor: null, ip: '203.0.113.10', requestId: reqId },
      key,
    );
    expect(replay.id).toBe(created.id);
    expect(replay.guestTrackingToken).toBeNull();

    await expect(
      service.createReport(
        {
          category: 'SITE_URL',
          platform: 'Website',
          target: 'https://berbeda.test/promo',
          observedAt: '2026-12-09T02:00:00.000Z',
        },
        { actor: null, ip: '203.0.113.10', requestId: reqId },
        key,
      ),
    ).rejects.toThrow(ConflictException);
  });

  it('allows guest tracking via X-Report-Token, returns 404 on wrong token, and rate-limits brute force with 429 + retryAfterSeconds', async () => {
    const { prisma } = makeFakePrisma();
    const service = new ReportingService(prisma, makeFakeStorage());
    const created = await service.createReport(
      {
        category: 'BANK_OR_EWALLET_ACCOUNT',
        platform: 'DANA',
        target: '0812-0000-1111',
        observedAt: '2026-12-09T02:00:00.000Z',
        enableTracking: true,
      },
      { actor: null, ip: '203.0.113.20', requestId: reqId },
      '10000000-0000-4000-8000-000000000002',
    );

    const fetched = await service.getReportDetail(created.id, {
      actor: null,
      ip: '203.0.113.20',
      guestToken: created.guestTrackingToken ?? undefined,
    });
    expect(fetched.id).toBe(created.id);
    expect(fetched.officialChannel.code).toBe('CEK_REKENING');

    for (let i = 0; i < 10; i += 1) {
      await expect(
        service.getReportDetail(created.id, {
          actor: null,
          ip: '203.0.113.99',
          guestToken: 'wrong-token-value-1234567890',
        }),
      ).rejects.toThrow(NotFoundException);
    }

    try {
      await service.getReportDetail(created.id, {
        actor: null,
        ip: '203.0.113.99',
        guestToken: 'wrong-token-value-1234567890',
      });
      expect.unreachable('Expected 429');
    } catch (err) {
      expect(err).toBeInstanceOf(HttpException);
      expect((err as HttpException).getStatus()).toBe(429);
    }
  });

  it('validates user evidence via StorageService, enforces owner isolation, computes duplicateCount for moderators, and blocks self-moderation', async () => {
    const { prisma } = makeFakePrisma();
    const storage = makeFakeStorage();
    const service = new ReportingService(prisma, storage);

    const signed = await service.signEvidenceUpload(
      { fileName: 'bukti.png', mime: 'image/png', sizeBytes: 12345 },
      { profileId: userA, roles: ['USER'], requestId: reqId },
    );
    expect(signed.objectKey.startsWith(`reports/uploads/${userA}/`)).toBe(true);

    const report1 = await service.createReport(
      {
        category: 'SITE_URL',
        platform: 'Website',
        target: 'https://duplikat.test/slot',
        observedAt: '2026-12-09T02:00:00.000Z',
        evidences: [
          { objectKey: signed.objectKey, mime: 'image/png', sizeBytes: 12345 },
        ],
      },
      {
        actor: { profileId: userA, roles: ['USER'], requestId: reqId },
        ip: '203.0.113.30',
        requestId: reqId,
      },
      '10000000-0000-4000-8000-000000000003',
    );
    expect(report1.evidences).toHaveLength(1);

    await service.createReport(
      {
        category: 'SITE_URL',
        platform: 'Website',
        target: 'https://duplikat.test/slot?utm_campaign=abc',
        observedAt: '2026-12-09T02:10:00.000Z',
      },
      {
        actor: { profileId: userB, roles: ['USER'], requestId: reqId },
        ip: '203.0.113.31',
        requestId: reqId,
      },
      '10000000-0000-4000-8000-000000000004',
    );

    await expect(
      service.getReportDetail(report1.id, {
        actor: { profileId: userB, roles: ['USER'], requestId: reqId },
        ip: '203.0.113.31',
      }),
    ).rejects.toThrow(NotFoundException);

    const queue = await service.listModerationReports(
      { limit: 20 },
      { profileId: modId, roles: ['MODERATOR'], requestId: reqId },
    );
    expect(queue.data).toHaveLength(2);
    expect(queue.data[0].duplicateCount).toBe(2);
    expect(queue.data[0].isOwnReport).toBe(false);

    await expect(
      service.transitionReport(
        report1.id,
        {
          revision: 1,
          toStatus: 'UNDER_REVIEW',
          reasonCode: 'OTHER',
        },
        { profileId: userA, roles: ['MODERATOR'], requestId: reqId },
        '10000000-0000-4000-8000-000000000005',
      ),
    ).rejects.toThrow(ForbiddenException);

    const reviewed = await service.transitionReport(
      report1.id,
      {
        revision: 1,
        toStatus: 'UNDER_REVIEW',
        reasonCode: 'OTHER',
      },
      { profileId: modId, roles: ['MODERATOR'], requestId: reqId },
      '10000000-0000-4000-8000-000000000006',
    );
    expect(reviewed.status).toBe('UNDER_REVIEW');
    expect(reviewed.revision).toBe(2);

    const ready = await service.transitionReport(
      report1.id,
      {
        revision: 2,
        toStatus: 'READY_TO_REPORT',
        reasonCode: 'READY_FOR_OFFICIAL_CHANNEL',
      },
      { profileId: modId, roles: ['MODERATOR'], requestId: reqId },
      '10000000-0000-4000-8000-000000000007',
    );
    expect(ready.status).toBe('READY_TO_REPORT');

    await expect(
      service.transitionReport(
        report1.id,
        {
          revision: 3,
          toStatus: 'FORWARDED',
          reasonCode: 'FORWARDED_WITH_REFERENCE',
        },
        { profileId: modId, roles: ['MODERATOR'], requestId: reqId },
        '10000000-0000-4000-8000-000000000008',
      ),
    ).rejects.toThrow(UnprocessableEntityException);

    const forwarded = await service.transitionReport(
      report1.id,
      {
        revision: 3,
        toStatus: 'FORWARDED',
        reasonCode: 'FORWARDED_WITH_REFERENCE',
        forwardingChannel: 'ADUAN_KONTEN',
        officialReference: 'ADK-2026-0001',
      },
      { profileId: modId, roles: ['MODERATOR'], requestId: reqId },
      '10000000-0000-4000-8000-000000000009',
    );
    expect(forwarded.status).toBe('FORWARDED');
    expect(forwarded.officialReference).toBe('ADK-2026-0001');
  });
});
