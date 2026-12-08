import { type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { vi } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { AuthService } from '../src/modules/auth/auth.service.js';
import { PrismaService } from '../src/modules/database/prisma.service.js';
import { StorageService } from '../src/modules/karya/storage.service.js';

const workerId = '13000000-1300-4000-8000-000000000001';
const foreignUserId = '13000000-1300-4000-8000-000000000002';
const partnerOwnerId = '13000000-1300-4000-8000-000000000003';
const adminId = '13000000-1300-4000-8000-000000000004';
const partnerId = '24000000-2400-4000-8000-000000000001';
const jobId = '35000000-3500-4000-8000-000000000001';
const draftJobId = '35000000-3500-4000-8000-000000000002';
const assignmentId = '46000000-4600-4000-8000-000000000001';
const now = new Date('2026-12-03T17:30:00.000Z');
const futureDeadline = new Date(Date.now() + 5 * 86_400_000);
const pastDeadline = new Date(Date.now() - 3_600_000);

type AssignmentStatus =
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'REVISION_REQUESTED'
  | 'APPROVED'
  | 'AWAITING_PAYMENT'
  | 'PROOF_SUBMITTED'
  | 'PAID'
  | 'DISPUTED'
  | 'EXPIRED'
  | 'CANCELLED';

interface SubmissionRecord {
  id: string;
  assignmentId: string;
  version: number;
  textBody: string | null;
  submittedAt: Date;
  files: Array<{
    id: string;
    submissionId: string;
    objectKey: string;
    mime: string;
    sizeBytes: bigint;
  }>;
  review: {
    id: string;
    submissionId: string;
    reviewerId: string;
    decision: 'APPROVE' | 'REVISE' | 'REJECT';
    reason: string | null;
    createdAt: Date;
  } | null;
}

interface PaymentRecord {
  id: string;
  assignmentId: string;
  amountIdr: bigint;
  status: 'AWAITING' | 'PROOF_SUBMITTED' | 'CONFIRMED' | 'DISPUTED';
  proofObjectKey: string | null;
  paidClaimedAt: Date | null;
  confirmedAt: Date | null;
  payerId: string | null;
  receiverId: string;
  createdAt: Date;
  updatedAt: Date;
}

interface DisputeRecord {
  id: string;
  assignmentId: string;
  openedBy: string;
  previousStatus: AssignmentStatus;
  reason: string;
  status: 'OPEN' | 'RESOLVED';
  resolution: string | null;
  resolvedBy: string | null;
  resolvedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

describe('Karya submission, review, revision limit, and disputes (WBS 4.3 / F04)', () => {
  let app: INestApplication<App>;
  let activeActor: 'WORKER' | 'FOREIGN' | 'PARTNER' | 'ADMIN' | 'ADMIN_PARTICIPANT' = 'WORKER';
  let assignmentStatus: AssignmentStatus = 'ASSIGNED';
  let deliverableType: 'TEXT' | 'FILE' | 'TEXT_AND_FILE' = 'TEXT';
  let assignmentDeadline = futureDeadline;
  let revisionLimit = 1;
  let revisionsUsed = 0;
  let startedAt: Date | null = null;
  let assignmentWorkerId = workerId;
  let submissions: SubmissionRecord[] = [];
  let payment: PaymentRecord | null = null;
  let disputes: DisputeRecord[] = [];
  let statusEvents: Array<{
    id: string;
    assignmentId: string;
    actorId: string | null;
    fromStatus: AssignmentStatus | null;
    toStatus: AssignmentStatus;
    reasonCode: string;
    createdAt: Date;
  }> = [];
  let storedIdem: Map<string, { requestHash: string; resourceId: string }>;

  const actorProfiles = () => ({
    WORKER: { authUserId: 'auth-w', profileId: workerId, roles: ['USER'] },
    FOREIGN: { authUserId: 'auth-f', profileId: foreignUserId, roles: ['USER', 'PARTNER'] },
    PARTNER: { authUserId: 'auth-p', profileId: partnerOwnerId, roles: ['USER', 'PARTNER'] },
    ADMIN: { authUserId: 'auth-a', profileId: adminId, roles: ['ADMIN', 'USER'] },
    ADMIN_PARTICIPANT: { authUserId: 'auth-ap', profileId: partnerOwnerId, roles: ['ADMIN', 'PARTNER', 'USER'] },
  });

  const makeAssignmentRow = () => ({
    id: assignmentId,
    jobId,
    workerId: assignmentWorkerId,
    status: assignmentStatus,
    titleSnapshot: '20 Deskripsi Produk UMKM (Sandbox)',
    instructionsSnapshot: 'Tulis dengan bahasa yang jelas dan jujur.',
    deliverableTypeSnapshot: deliverableType,
    criteriaSnapshot: 'Minimal 40 kata per deskripsi.',
    rewardSnapshot: 25000n,
    deadlineSnapshot: assignmentDeadline,
    revisionLimitSnapshot: revisionLimit,
    paymentCommitmentSnapshot: 'Simulasi pembayaran sandbox maksimal 3 hari kerja.',
    demoOnlySnapshot: true,
    fundingStatusSnapshot: 'SANDBOX_FUNDED',
    revisionsUsed,
    assignedAt: now,
    startedAt,
    expiresAt: assignmentDeadline,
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
    submissions: [...submissions].sort((a, b) => b.version - a.version),
    payment,
    disputes: [...disputes]
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .map((d) => ({
        ...d,
        opener: { username: d.openedBy === workerId ? 'pekerja_satu' : 'mitra_satu' },
      })),
  });

  const makeDisputeWithAssignment = (d: DisputeRecord) => ({
    ...d,
    opener: { username: d.openedBy === workerId ? 'pekerja_satu' : 'mitra_satu' },
    assignment: {
      id: assignmentId,
      jobId,
      titleSnapshot: '20 Deskripsi Produk UMKM (Sandbox)',
      status: assignmentStatus,
      workerId: assignmentWorkerId,
      rewardSnapshot: 25000n,
      demoOnlySnapshot: true,
      worker: { username: 'pekerja_satu' },
      job: {
        partnerId,
        partner: {
          id: partnerId,
          ownerId: partnerOwnerId,
          displayName: 'UMKM Sandbox Pulih',
        },
      },
    },
  });

  const mockTx = {
    $queryRaw: vi.fn().mockImplementation((strings: TemplateStringsArray, ...values: unknown[]) => {
      const sql = strings.join(' ');
      if (sql.includes('UPDATE pulih_private.jobs')) {
        return Promise.resolve([]);
      }
      if (sql.includes('FROM pulih_private.job_assignments a')) {
        const id = values[0] as string;
        if (id !== assignmentId) return Promise.resolve([]);
        return Promise.resolve([{
          id: assignmentId,
          job_id: jobId,
          worker_id: assignmentWorkerId,
          partner_id: partnerId,
          partner_owner_id: partnerOwnerId,
          status: assignmentStatus,
          deliverable_type_snapshot: deliverableType,
          reward_snapshot: 25000n,
          deadline_snapshot: assignmentDeadline,
          revision_limit_snapshot: revisionLimit,
          revisions_used: revisionsUsed,
          started_at: startedAt,
        }]);
      }
      if (sql.includes('FROM pulih_private.job_disputes d')) {
        const id = values[0] as string;
        const found = disputes.find((item) => item.id === id);
        if (!found) return Promise.resolve([]);
        return Promise.resolve([{
          id: found.id,
          assignment_id: found.assignmentId,
          opened_by: found.openedBy,
          previous_status: found.previousStatus,
          status: found.status,
          assignment_status: assignmentStatus,
          worker_id: assignmentWorkerId,
          partner_owner_id: partnerOwnerId,
          reward_snapshot: 25000n,
        }]);
      }
      return Promise.resolve([]);
    }),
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
    job: {
      findUnique: vi.fn().mockImplementation(({ where }: { where: { id: string } }) => {
        if (where.id === draftJobId) {
          return Promise.resolve({
            id: draftJobId,
            status: 'DRAFT',
            fundingStatus: 'UNFUNDED',
            partner: { ownerId: partnerOwnerId, status: 'VERIFIED' },
          });
        }
        return Promise.resolve(null);
      }),
    },
    jobAssignment: {
      findUnique: vi.fn().mockImplementation(({ where }: { where: { id: string } }) =>
        Promise.resolve(where.id === assignmentId ? makeAssignmentRow() : null),
      ),
      update: vi.fn().mockImplementation(({ data }: { data: { status?: AssignmentStatus; startedAt?: Date; revisionsUsed?: { increment: number } } }) => {
        if (data.status) assignmentStatus = data.status;
        if (data.startedAt) startedAt = data.startedAt;
        if (data.revisionsUsed) revisionsUsed += data.revisionsUsed.increment;
        return Promise.resolve(makeAssignmentRow());
      }),
    },
    jobSubmission: {
      findFirst: vi.fn().mockImplementation(({ where }: { where: { assignmentId: string } }) => {
        const list = submissions
          .filter((s) => s.assignmentId === where.assignmentId)
          .sort((a, b) => b.version - a.version);
        return Promise.resolve(list[0] ?? null);
      }),
      findUnique: vi.fn().mockImplementation(({ where }: { where: { id: string } }) => {
        const found = submissions.find((s) => s.id === where.id);
        return Promise.resolve(found ?? null);
      }),
      create: vi.fn().mockImplementation(({ data }: { data: { id: string; assignmentId: string; version: number; textBody: string | null; files?: { create: Array<{ id: string; objectKey: string; mime: string; sizeBytes: bigint }> } } }) => {
        const rec: SubmissionRecord = {
          id: data.id,
          assignmentId: data.assignmentId,
          version: data.version,
          textBody: data.textBody,
          submittedAt: now,
          files: (data.files?.create ?? []).map((f) => ({
            ...f,
            submissionId: data.id,
          })),
          review: null,
        };
        submissions.push(rec);
        return Promise.resolve(rec);
      }),
    },
    jobReview: {
      create: vi.fn().mockImplementation(({ data }: { data: { id: string; submissionId: string; reviewerId: string; decision: 'APPROVE' | 'REVISE' | 'REJECT'; reason: string | null } }) => {
        const sub = submissions.find((s) => s.id === data.submissionId);
        const rec = { ...data, createdAt: now };
        if (sub) sub.review = rec;
        return Promise.resolve(rec);
      }),
    },
    jobPayment: {
      findUnique: vi.fn().mockImplementation(({ where }: { where: { assignmentId: string } }) =>
        Promise.resolve(payment && payment.assignmentId === where.assignmentId ? payment : null),
      ),
      upsert: vi.fn().mockImplementation(({ create, update }: { create: Omit<PaymentRecord, 'createdAt' | 'updatedAt' | 'proofObjectKey' | 'paidClaimedAt' | 'confirmedAt'>; update: { status?: PaymentRecord['status'] } }) => {
        if (!payment) {
          payment = {
            ...create,
            proofObjectKey: null,
            paidClaimedAt: null,
            confirmedAt: null,
            createdAt: now,
            updatedAt: now,
          };
        } else if (update.status) {
          payment = { ...payment, status: update.status, updatedAt: now };
        }
        return Promise.resolve(payment);
      }),
      updateMany: vi.fn().mockImplementation(({ data }: { data: { status: PaymentRecord['status'] } }) => {
        if (!payment) return Promise.resolve({ count: 0 });
        payment = { ...payment, status: data.status, updatedAt: now };
        return Promise.resolve({ count: 1 });
      }),
    },
    jobDispute: {
      findFirst: vi.fn().mockImplementation(({ where }: { where: { assignmentId: string; status: 'OPEN' } }) =>
        Promise.resolve(
          disputes.find((d) => d.assignmentId === where.assignmentId && d.status === where.status) ?? null,
        ),
      ),
      findUnique: vi.fn().mockImplementation(({ where }: { where: { id: string } }) => {
        const found = disputes.find((d) => d.id === where.id);
        return Promise.resolve(found ? makeDisputeWithAssignment(found) : null);
      }),
      findMany: vi.fn().mockImplementation(({ where }: { where?: { status?: 'OPEN' | 'RESOLVED' } }) => {
        const filtered = where?.status
          ? disputes.filter((d) => d.status === where.status)
          : disputes;
        return Promise.resolve(filtered.map(makeDisputeWithAssignment));
      }),
      create: vi.fn().mockImplementation(({ data }: { data: { id: string; assignmentId: string; openedBy: string; previousStatus: AssignmentStatus; reason: string; status: 'OPEN' } }) => {
        const rec: DisputeRecord = {
          ...data,
          resolution: null,
          resolvedBy: null,
          resolvedAt: null,
          createdAt: now,
          updatedAt: now,
        };
        disputes.push(rec);
        return Promise.resolve(makeDisputeWithAssignment(rec));
      }),
      update: vi.fn().mockImplementation(({ where, data }: { where: { id: string }; data: { status: 'RESOLVED'; resolution: string; resolvedBy: string; resolvedAt: Date } }) => {
        const idx = disputes.findIndex((d) => d.id === where.id);
        const existing = disputes[idx];
        if (!existing) throw new Error('missing dispute');
        const updated: DisputeRecord = { ...existing, ...data, updatedAt: now };
        disputes[idx] = updated;
        return Promise.resolve(makeDisputeWithAssignment(updated));
      }),
    },
    jobStatusEvent: {
      create: vi.fn().mockImplementation(({ data }: { data: { id: string; assignmentId: string; actorId: string | null; fromStatus: AssignmentStatus | null; toStatus: AssignmentStatus; reasonCode: string } }) => {
        const ev = { ...data, createdAt: now };
        statusEvents.push(ev);
        return Promise.resolve(ev);
      }),
      createMany: vi.fn().mockImplementation(({ data }: { data: Array<{ id: string; assignmentId: string; actorId: string | null; fromStatus: AssignmentStatus | null; toStatus: AssignmentStatus; reasonCode: string }> }) => {
        for (const item of data) {
          statusEvents.push({ ...item, createdAt: now });
        }
        return Promise.resolve({ count: data.length });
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
      .overrideProvider(StorageService)
      .useValue({
        assertObjectValid: vi
          .fn()
          .mockImplementation((_key: string, opts: { expectedMime?: string }) =>
            Promise.resolve({
              sizeBytes: 102400,
              mime: opts.expectedMime ?? 'application/pdf',
            }),
          ),
      })
      .compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  beforeEach(() => {
    activeActor = 'WORKER';
    assignmentStatus = 'ASSIGNED';
    deliverableType = 'TEXT';
    assignmentDeadline = futureDeadline;
    revisionLimit = 1;
    revisionsUsed = 0;
    startedAt = null;
    assignmentWorkerId = workerId;
    submissions = [];
    payment = null;
    disputes = [];
    statusEvents = [];
    storedIdem = new Map();
    vi.clearAllMocks();
  });

  afterAll(async () => {
    await app.close();
  });

  it('returns 404 (not 409) when worker attempts to claim a DRAFT or UNFUNDED job', async () => {
    activeActor = 'WORKER';
    await request(app.getHttpServer())
      .post(`/api/v1/karya/jobs/${draftJobId}/claim`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', 'a0000000-a000-4000-8000-000000000001')
      .expect(404);
  });

  it('runs versioned submission, partner REVISE with limit enforcement, v2 submit, and APPROVE -> AWAITING_PAYMENT + payment row', async () => {
    // Foreign worker gets 404
    activeActor = 'FOREIGN';
    await request(app.getHttpServer())
      .post(`/api/v1/karya/assignments/${assignmentId}/submissions`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', 'a0000000-a000-4000-8000-000000000002')
      .send({ textBody: 'Isi dari pekerja asing.' })
      .expect(404);

    // Worker cannot submit empty text for TEXT deliverable
    activeActor = 'WORKER';
    await request(app.getHttpServer())
      .post(`/api/v1/karya/assignments/${assignmentId}/submissions`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', 'a0000000-a000-4000-8000-000000000003')
      .send({})
      .expect(422);

    // Worker submits version 1 directly from ASSIGNED
    const v1Key = 'a0000000-a000-4000-8000-000000000004';
    const v1Res = await request(app.getHttpServer())
      .post(`/api/v1/karya/assignments/${assignmentId}/submissions`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', v1Key)
      .send({ textBody: 'Hasil versi 1 untuk 20 deskripsi produk UMKM.' })
      .expect(201);
    expect(v1Res.body.data.status).toBe('SUBMITTED');
    expect(v1Res.body.data.startedAt).not.toBeNull();
    expect(v1Res.body.data.submissions).toHaveLength(1);
    expect(v1Res.body.data.submissions[0].version).toBe(1);
    const v1Id = v1Res.body.data.submissions[0].id as string;

    // Idempotent replay returns same assignment without incrementing version
    const v1Replay = await request(app.getHttpServer())
      .post(`/api/v1/karya/assignments/${assignmentId}/submissions`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', v1Key)
      .send({ textBody: 'Hasil versi 1 untuk 20 deskripsi produk UMKM.' })
      .expect(201);
    expect(v1Replay.body.data.submissions).toHaveLength(1);

    // Duplicate submission while SUBMITTED is rejected 409
    await request(app.getHttpServer())
      .post(`/api/v1/karya/assignments/${assignmentId}/submissions`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', 'a0000000-a000-4000-8000-000000000005')
      .send({ textBody: 'Coba kirim ulang sebelum direview.' })
      .expect(409);

    // Foreign partner gets 404 on review
    activeActor = 'FOREIGN';
    await request(app.getHttpServer())
      .post(`/api/v1/karya/submissions/${v1Id}/review`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', 'a0000000-a000-4000-8000-000000000006')
      .send({ decision: 'REVISE', reason: 'Perlu lengkapi 2 produk terakhir.' })
      .expect(404);

    // Partner REVISE without reason rejected 422
    activeActor = 'PARTNER';
    await request(app.getHttpServer())
      .post(`/api/v1/karya/submissions/${v1Id}/review`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', 'a0000000-a000-4000-8000-000000000007')
      .send({ decision: 'REVISE' })
      .expect(422);

    // Partner REVISE succeeds -> revisionsUsed 0 -> 1, status REVISION_REQUESTED
    const reviseRes = await request(app.getHttpServer())
      .post(`/api/v1/karya/submissions/${v1Id}/review`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', 'a0000000-a000-4000-8000-000000000008')
      .send({ decision: 'REVISE', reason: 'Mohon tambahkan rincian ukuran kemasan pada 3 produk.' })
      .expect(201);
    expect(reviseRes.body.data.status).toBe('REVISION_REQUESTED');
    expect(reviseRes.body.data.revisionsUsed).toBe(1);

    // Worker submits version 2 (append-only, v1 kept)
    activeActor = 'WORKER';
    const v2Res = await request(app.getHttpServer())
      .post(`/api/v1/karya/assignments/${assignmentId}/submissions`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', 'a0000000-a000-4000-8000-000000000009')
      .send({ textBody: 'Hasil versi 2 lengkap dengan ukuran kemasan semua produk.' })
      .expect(201);
    expect(v2Res.body.data.status).toBe('SUBMITTED');
    expect(v2Res.body.data.submissions).toHaveLength(2);
    expect(v2Res.body.data.submissions[0].version).toBe(2);
    const v2Id = v2Res.body.data.submissions[0].id as string;

    // Partner cannot review old version 1 (409)
    activeActor = 'PARTNER';
    await request(app.getHttpServer())
      .post(`/api/v1/karya/submissions/${v1Id}/review`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', 'a0000000-a000-4000-8000-000000000010')
      .send({ decision: 'APPROVE' })
      .expect(409);

    // Partner cannot REVISE again because revisionsUsed (1) === revisionLimitSnapshot (1) -> 422
    await request(app.getHttpServer())
      .post(`/api/v1/karya/submissions/${v2Id}/review`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', 'a0000000-a000-4000-8000-000000000011')
      .send({ decision: 'REVISE', reason: 'Masih ingin minta revisi tambahan.' })
      .expect(422);

    // Partner APPROVE on version 2 -> AWAITING_PAYMENT + atomic job_payments (AWAITING) + 2 events
    const approveRes = await request(app.getHttpServer())
      .post(`/api/v1/karya/submissions/${v2Id}/review`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', 'a0000000-a000-4000-8000-000000000012')
      .send({ decision: 'APPROVE' })
      .expect(201);
    expect(approveRes.body.data.status).toBe('AWAITING_PAYMENT');
    expect(approveRes.body.data.payment).toEqual(
      expect.objectContaining({
        amountIdr: '25000',
        status: 'AWAITING',
      }),
    );
    expect(statusEvents.map((e) => e.toStatus)).toContain('APPROVED');
    expect(statusEvents.map((e) => e.toStatus)).toContain('AWAITING_PAYMENT');
  });

  it('blocks expired submission (422), blocks self-review (403), and handles REJECT -> CANCELLED', async () => {
    assignmentDeadline = pastDeadline;
    activeActor = 'WORKER';
    await request(app.getHttpServer())
      .post(`/api/v1/karya/assignments/${assignmentId}/submissions`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', 'a0000000-a000-4000-8000-000000000013')
      .send({ textBody: 'Terlambat kirim setelah tenggat.' })
      .expect(422);

    // Self-review blocked 403
    assignmentDeadline = futureDeadline;
    assignmentStatus = 'SUBMITTED';
    assignmentWorkerId = partnerOwnerId;
    submissions = [{
      id: '57000000-5700-4000-8000-000000000001',
      assignmentId,
      version: 1,
      textBody: 'Self submission.',
      submittedAt: now,
      files: [],
      review: null,
    }];
    activeActor = 'PARTNER';
    await request(app.getHttpServer())
      .post('/api/v1/karya/submissions/57000000-5700-4000-8000-000000000001/review')
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', 'a0000000-a000-4000-8000-000000000014')
      .send({ decision: 'APPROVE' })
      .expect(403);

    // Legitimate REJECT moves to CANCELLED
    assignmentWorkerId = workerId;
    const rejectRes = await request(app.getHttpServer())
      .post('/api/v1/karya/submissions/57000000-5700-4000-8000-000000000001/review')
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', 'a0000000-a000-4000-8000-000000000015')
      .send({ decision: 'REJECT', reason: 'Hasil tidak sesuai kriteria penerimaan sama sekali.' })
      .expect(201);
    expect(rejectRes.body.data.status).toBe('CANCELLED');
  });

  it('opens dispute freezing payment, rejects duplicate open dispute, blocks admin self-resolution, and resolves without automatic PAID', async () => {
    assignmentStatus = 'AWAITING_PAYMENT';
    payment = {
      id: '68000000-6800-4000-8000-000000000001',
      assignmentId,
      amountIdr: 25000n,
      status: 'AWAITING',
      proofObjectKey: null,
      paidClaimedAt: null,
      confirmedAt: null,
      payerId: partnerOwnerId,
      receiverId: workerId,
      createdAt: now,
      updatedAt: now,
    };

    // Foreign user gets 404
    activeActor = 'FOREIGN';
    await request(app.getHttpServer())
      .post(`/api/v1/karya/assignments/${assignmentId}/disputes`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', 'a0000000-a000-4000-8000-000000000016')
      .send({ reason: 'Saya bukan peserta tugas ini.' })
      .expect(404);

    // Worker opens dispute (including scam report keyword) -> DISPUTED + payment frozen to DISPUTED
    activeActor = 'WORKER';
    const openRes = await request(app.getHttpServer())
      .post(`/api/v1/karya/assignments/${assignmentId}/disputes`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', 'a0000000-a000-4000-8000-000000000017')
      .send({ reason: 'Mitra meminta wajib deposit dulu sebelum mentransfer upah.' })
      .expect(201);
    expect(openRes.body.data.status).toBe('OPEN');
    expect(openRes.body.data.previousStatus).toBe('AWAITING_PAYMENT');
    expect(assignmentStatus).toBe('DISPUTED');
    expect(payment.status).toBe('DISPUTED');
    const disputeId = openRes.body.data.id as string;

    // Duplicate open dispute conflicts 409
    await request(app.getHttpServer())
      .post(`/api/v1/karya/assignments/${assignmentId}/disputes`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', 'a0000000-a000-4000-8000-000000000018')
      .send({ reason: 'Membuka sengketa kedua pada tugas yang sama.' })
      .expect(409);

    // Non-admin blocked 403 on admin disputes queue
    await request(app.getHttpServer())
      .get('/api/v1/admin/disputes')
      .set('Authorization', 'Bearer token')
      .expect(403);

    // Admin participant blocked 403 (anti self-resolution)
    activeActor = 'ADMIN_PARTICIPANT';
    await request(app.getHttpServer())
      .post(`/api/v1/admin/disputes/${disputeId}/resolve`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', 'a0000000-a000-4000-8000-000000000019')
      .send({
        targetStatus: 'CANCELLED',
        resolution: 'Mencoba menyelesaikan sengketa sendiri.',
      })
      .expect(403);

    // Admin cannot pass PAID as targetStatus (400)
    activeActor = 'ADMIN';
    await request(app.getHttpServer())
      .post(`/api/v1/admin/disputes/${disputeId}/resolve`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', 'a0000000-a000-4000-8000-000000000020')
      .send({
        targetStatus: 'PAID',
        resolution: 'Tidak boleh otomatis menandai PAID tanpa konfirmasi pekerja.',
      })
      .expect(400);

    // Admin lists open disputes
    const queueRes = await request(app.getHttpServer())
      .get('/api/v1/admin/disputes')
      .set('Authorization', 'Bearer token')
      .expect(200);
    expect(queueRes.body.data).toHaveLength(1);
    expect(queueRes.body.data[0].id).toBe(disputeId);

    // Admin resolves dispute back to PREVIOUS (AWAITING_PAYMENT) -> restores payment to AWAITING
    const resolveRes = await request(app.getHttpServer())
      .post(`/api/v1/admin/disputes/${disputeId}/resolve`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', 'a0000000-a000-4000-8000-000000000021')
      .send({
        targetStatus: 'PREVIOUS',
        resolution: 'Mitra telah diperingatkan dan diminta melanjutkan pembayaran tanpa syarat tambahan.',
      })
      .expect(201);
    expect(resolveRes.body.data.status).toBe('RESOLVED');
    expect(assignmentStatus).toBe('AWAITING_PAYMENT');
    expect(payment.status).toBe('AWAITING');
  });

  it('validates TEXT_AND_FILE private object keys and creates job_payments when admin resolves a pre-approval dispute to AWAITING_PAYMENT', async () => {
    deliverableType = 'TEXT_AND_FILE';
    activeActor = 'WORKER';

    // Public URL objectKey rejected 422
    await request(app.getHttpServer())
      .post(`/api/v1/karya/assignments/${assignmentId}/submissions`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', 'a0000000-a000-4000-8000-000000000022')
      .send({
        textBody: 'Ringkasan laporan disertai lampiran.',
        files: [{ objectKey: 'https://public.example/file.pdf', mime: 'application/pdf', sizeBytes: 2048 }],
      })
      .expect(422);

    // Valid private objectKey succeeds
    const fileSubRes = await request(app.getHttpServer())
      .post(`/api/v1/karya/assignments/${assignmentId}/submissions`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', 'a0000000-a000-4000-8000-000000000023')
      .send({
        textBody: 'Ringkasan laporan disertai lampiran PDF.',
        files: [{
          objectKey: `karya/assignments/${assignmentId}/submissions/hasil-v1.pdf`,
          mime: 'application/pdf',
          sizeBytes: 102400,
        }],
      })
      .expect(201);
    expect(fileSubRes.body.data.submissions[0].files).toEqual([
      expect.objectContaining({
        objectKey: `karya/assignments/${assignmentId}/submissions/hasil-v1.pdf`,
        mime: 'application/pdf',
        sizeBytes: '102400',
      }),
    ]);

    // Worker opens dispute while SUBMITTED (no payment row exists yet)
    const openRes = await request(app.getHttpServer())
      .post(`/api/v1/karya/assignments/${assignmentId}/disputes`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', 'a0000000-a000-4000-8000-000000000024')
      .send({ reason: 'Mitra tidak merespons tinjauan hasil kerja lebih dari 5 hari.' })
      .expect(201);
    expect(payment).toBeNull();

    // Admin resolves directly to AWAITING_PAYMENT -> atomically creates payment row
    activeActor = 'ADMIN';
    const resolveRes = await request(app.getHttpServer())
      .post(`/api/v1/admin/disputes/${openRes.body.data.id as string}/resolve`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', 'a0000000-a000-4000-8000-000000000025')
      .send({
        targetStatus: 'AWAITING_PAYMENT',
        resolution: 'Hasil kerja memenuhi seluruh kriteria penerimaan dan layak lanjut ke pembayaran.',
      })
      .expect(201);
    expect(resolveRes.body.data.status).toBe('RESOLVED');
    expect(assignmentStatus).toBe('AWAITING_PAYMENT');
    expect(payment).toEqual(
      expect.objectContaining({
        amountIdr: 25000n,
        status: 'AWAITING',
      }),
    );
  });
});
