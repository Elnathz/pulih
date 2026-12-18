import { type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { vi } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { AuthService } from '../src/modules/auth/auth.service.js';
import { PrismaService } from '../src/modules/database/prisma.service.js';

const workerId = '12000000-1200-4000-8000-000000000001';
const otherWorkerId = '12000000-1200-4000-8000-000000000002';
const partnerOwnerId = '12000000-1200-4000-8000-000000000003';
const partnerId = '23000000-2300-4000-8000-000000000001';
const jobId = '34000000-3400-4000-8000-000000000001';
const assignmentId = '45000000-4500-4000-8000-000000000001';
const now = new Date('2026-12-03T15:30:00.000Z');
const futureDeadline = new Date(Date.now() + 7 * 86_400_000);

describe('Karya atomic claim and assignment workspace HTTP boundaries (WBS 4.2 / F04)', () => {
  let app: INestApplication<App>;
  let activeActor: 'WORKER' | 'OTHER_WORKER' | 'PARTNER_OWNER' = 'WORKER';
  let remainingQuota = 1;
  let claimedCount = 0;
  let assignmentStatus: 'ASSIGNED' | 'IN_PROGRESS' = 'ASSIGNED';
  let assignmentCreated = false;
  let storedIdem: Map<string, { requestHash: string; resourceId: string }>;
  let statusEvents: Array<{
    id: string;
    assignmentId: string;
    actorId: string | null;
    fromStatus: string | null;
    toStatus: string;
    reasonCode: string;
    createdAt: Date;
  }>;

  const actorProfiles = () => ({
    WORKER: { authUserId: 'auth-w1', profileId: workerId, roles: ['USER'] },
    OTHER_WORKER: { authUserId: 'auth-w2', profileId: otherWorkerId, roles: ['USER'] },
    PARTNER_OWNER: {
      authUserId: 'auth-p1',
      profileId: partnerOwnerId,
      roles: ['USER', 'PARTNER'],
    },
  });

  const makeAssignmentRow = (id = assignmentId) => ({
    id,
    jobId,
    workerId,
    status: assignmentStatus,
    titleSnapshot: '20 Deskripsi Produk UMKM (Sandbox)',
    instructionsSnapshot: 'Gunakan Bahasa Indonesia rapi tanpa klaim berlebihan.',
    deliverableTypeSnapshot: 'TEXT',
    criteriaSnapshot: '20 deskripsi produk minimal 40 kata.',
    rewardSnapshot: 20000n,
    deadlineSnapshot: futureDeadline,
    revisionLimitSnapshot: 2,
    paymentCommitmentSnapshot: 'Simulasi pembayaran sandbox maksimal 3 hari kerja.',
    demoOnlySnapshot: true,
    fundingStatusSnapshot: 'SANDBOX_FUNDED',
    revisionsUsed: 0,
    assignedAt: now,
    startedAt: assignmentStatus === 'IN_PROGRESS' ? now : null,
    expiresAt: futureDeadline,
    updatedAt: now,
    worker: { username: 'pekerja_satu' },
    job: {
      id: jobId,
      partnerId,
      partner: {
        id: partnerId,
        ownerId: partnerOwnerId,
        displayName: 'UMKM Sandbox Pulih',
        demoOnly: true,
        status: 'VERIFIED',
        verifiedAt: now,
      },
    },
    statusEvents,
  });

  const mockTx = {
    $queryRaw: vi.fn().mockImplementation((strings: TemplateStringsArray, ...values: unknown[]) => {
      const sql = strings.join(' ');
      if (sql.includes('UPDATE pulih_private.jobs')) {
        const claimant = values[1] as string;
        if (claimant === partnerOwnerId || claimedCount >= remainingQuota) {
          return Promise.resolve([]);
        }
        claimedCount += 1;
        return Promise.resolve([{
          id: jobId,
          partner_id: partnerId,
          title: '20 Deskripsi Produk UMKM (Sandbox)',
          instructions: 'Gunakan Bahasa Indonesia rapi tanpa klaim berlebihan.',
          deliverable_type: 'TEXT',
          acceptance_criteria: '20 deskripsi produk minimal 40 kata.',
          reward_idr: 20000n,
          deadline_at: futureDeadline,
          revision_limit: 2,
          payment_commitment: 'Simulasi pembayaran sandbox maksimal 3 hari kerja.',
          demo_only: true,
          funding_status: 'SANDBOX_FUNDED',
          quota: remainingQuota,
          claimed_count: claimedCount,
        }]);
      }
      if (sql.includes('FROM pulih_private.job_assignments')) {
        const id = values[0] as string;
        if (id !== assignmentId || !assignmentCreated) return Promise.resolve([]);
        return Promise.resolve([{
          id: assignmentId,
          job_id: jobId,
          worker_id: workerId,
          status: assignmentStatus,
          deadline_snapshot: futureDeadline,
        }]);
      }
      return Promise.resolve([]);
    }),
    dailyCheckin: {
      count: vi.fn().mockResolvedValue(3),
    },
    idempotencyKey: {
      deleteMany: vi.fn().mockResolvedValue({ count: 0 }),
      findUnique: vi.fn().mockImplementation(({ where }: { where: { userId_operation_key: { userId: string; key: string; operation: string } } }) => {
        const k = `${where.userId_operation_key.userId}:${where.userId_operation_key.key}:${where.userId_operation_key.operation}`;
        const hit = storedIdem.get(k);
        return Promise.resolve(hit ? { ...hit, expiresAt: new Date(Date.now() + 60_000) } : null);
      }),
      create: vi.fn().mockImplementation(({ data }: { data: { userId: string; key: string; operation: string; requestHash: string; resourceId: string } }) => {
        storedIdem.set(`${data.userId}:${data.key}:${data.operation}`, {
          requestHash: data.requestHash,
          resourceId: data.resourceId,
        });
        return Promise.resolve(data);
      }),
    },
    partner: {
      findUnique: vi.fn().mockImplementation(({ where }: { where: { ownerId?: string } }) => {
        if (where.ownerId === partnerOwnerId) {
          return Promise.resolve({ id: partnerId });
        }
        return Promise.resolve(null);
      }),
    },
    job: {
      findUnique: vi.fn().mockImplementation(({ where }: { where: { id: string } }) => {
        if (where.id !== jobId) return Promise.resolve(null);
        return Promise.resolve({
          id: jobId,
          status: 'OPEN',
          partner: { ownerId: partnerOwnerId, status: 'VERIFIED' },
        });
      }),
    },
    jobAssignment: {
      create: vi.fn().mockImplementation(({ data }: { data: { id: string } }) => {
        assignmentCreated = true;
        statusEvents.push({
          id: '56000000-5600-4000-8000-000000000001',
          assignmentId: data.id,
          actorId: workerId,
          fromStatus: null,
          toStatus: 'ASSIGNED',
          reasonCode: 'JOB_CLAIMED',
          createdAt: now,
        });
        return Promise.resolve(makeAssignmentRow(data.id));
      }),
      findUnique: vi.fn().mockImplementation(({ where }: { where: { id: string } }) => {
        if (!assignmentCreated) return Promise.resolve(null);
        return Promise.resolve(makeAssignmentRow(where.id));
      }),
      findMany: vi.fn().mockImplementation(() =>
        Promise.resolve(assignmentCreated ? [makeAssignmentRow(assignmentId)] : []),
      ),
      update: vi.fn().mockImplementation(({ data }: { data: { status: 'IN_PROGRESS' } }) => {
        assignmentStatus = data.status;
        return Promise.resolve(makeAssignmentRow(assignmentId));
      }),
    },
    jobStatusEvent: {
      create: vi.fn().mockImplementation(({ data }: { data: { assignmentId: string; actorId: string; fromStatus: string | null; toStatus: string; reasonCode: string } }) => {
        const entry = {
          id: '56000000-5600-4000-8000-000000000002',
          ...data,
          createdAt: now,
        };
        statusEvents.push(entry);
        return Promise.resolve(entry);
      }),
    },
    auditLog: {
      create: vi.fn().mockResolvedValue({}),
    },
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(AuthService)
      .useValue({
        authenticate: vi.fn().mockImplementation(() => {
          const actor = actorProfiles()[activeActor];
          return Promise.resolve({
            authUserId: actor.authUserId,
            profile: {
              id: actor.profileId,
              status: 'ACTIVE',
              timezone: 'Asia/Jakarta',
              adultConfirmed: true,
              roles: actor.roles,
            },
          });
        }),
        assertEmailVerified: vi.fn(),
        assertRequiredConsents: vi.fn(),
      })
      .overrideProvider(PrismaService)
      .useValue({
        getClient: () => ({
          ...mockTx,
          $transaction: vi.fn((fn: (tx: typeof mockTx) => Promise<unknown>) => fn(mockTx)),
        }),
      })
      .compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  beforeEach(() => {
    activeActor = 'WORKER';
    remainingQuota = 1;
    claimedCount = 0;
    assignmentStatus = 'ASSIGNED';
    assignmentCreated = false;
    storedIdem = new Map();
    statusEvents = [];
    vi.clearAllMocks();
  });

  afterAll(async () => {
    await app.close();
  });

  it('blocks partner owner from self-claiming their own job with 403', async () => {
    activeActor = 'PARTNER_OWNER';
    await request(app.getHttpServer())
      .post(`/api/v1/karya/jobs/${jobId}/claim`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', '90000000-9000-4000-8000-000000000001')
      .expect(403);
    expect(claimedCount).toBe(0);
  });

  it('claims last seat atomically with immutable snapshot, replays idempotently, and rejects second worker with 409 SLOT_UNAVAILABLE', async () => {
    const claimKey = '90000000-9000-4000-8000-000000000002';
    const first = await request(app.getHttpServer())
      .post(`/api/v1/karya/jobs/${jobId}/claim`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', claimKey)
      .expect(201);
    expect(first.body.data.status).toBe('ASSIGNED');
    expect(first.body.data.rewardSnapshot).toBe('20000');
    expect(first.body.data.demoOnlySnapshot).toBe(true);
    expect(first.body.data.fundingStatusSnapshot).toBe('SANDBOX_FUNDED');
    expect(claimedCount).toBe(1);

    // Same worker + same Idempotency-Key replays without consuming extra quota
    const replay = await request(app.getHttpServer())
      .post(`/api/v1/karya/jobs/${jobId}/claim`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', claimKey)
      .expect(201);
    expect(replay.body.data.id).toBe(first.body.data.id);
    expect(claimedCount).toBe(1);

    // Second worker trying to claim exhausted seat gets 409 SLOT_UNAVAILABLE
    activeActor = 'OTHER_WORKER';
    const second = await request(app.getHttpServer())
      .post(`/api/v1/karya/jobs/${jobId}/claim`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', '90000000-9000-4000-8000-000000000003')
      .expect(409);
    expect(second.body.error.code).toBe('SLOT_UNAVAILABLE');
  });

  it('enforces assignment participant isolation (anti-IDOR 404) and handles ASSIGNED -> IN_PROGRESS transition', async () => {
    assignmentCreated = true;
    statusEvents = [{
      id: '56000000-5600-4000-8000-000000000001',
      assignmentId,
      actorId: workerId,
      fromStatus: null,
      toStatus: 'ASSIGNED',
      reasonCode: 'JOB_CLAIMED',
      createdAt: now,
    }];

    // Foreign worker gets 404 on workspace detail and start
    activeActor = 'OTHER_WORKER';
    await request(app.getHttpServer())
      .get(`/api/v1/karya/assignments/${assignmentId}`)
      .set('Authorization', 'Bearer token')
      .expect(404);
    await request(app.getHttpServer())
      .post(`/api/v1/karya/assignments/${assignmentId}/start`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', '90000000-9000-4000-8000-000000000004')
      .expect(404);

    // Partner owner can view assignment workspace (without worker health/finance data)
    activeActor = 'PARTNER_OWNER';
    const partnerView = await request(app.getHttpServer())
      .get(`/api/v1/karya/assignments/${assignmentId}`)
      .set('Authorization', 'Bearer token')
      .expect(200);
    expect(partnerView.body.data.workerUsername).toBe('pekerja_satu');
    expect(partnerView.body.data.events).toHaveLength(1);

    // Worker starts assignment: ASSIGNED -> IN_PROGRESS
    activeActor = 'WORKER';
    const started = await request(app.getHttpServer())
      .post(`/api/v1/karya/assignments/${assignmentId}/start`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', '90000000-9000-4000-8000-000000000005')
      .expect(201);
    expect(started.body.data.status).toBe('IN_PROGRESS');

    // Duplicate start with new key conflicts 409
    await request(app.getHttpServer())
      .post(`/api/v1/karya/assignments/${assignmentId}/start`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', '90000000-9000-4000-8000-000000000006')
      .expect(409);
  });
});
