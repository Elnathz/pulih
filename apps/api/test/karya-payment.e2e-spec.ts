import { type INestApplication, ServiceUnavailableException, UnprocessableEntityException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { vi } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { AuthService } from '../src/modules/auth/auth.service.js';
import { PrismaService } from '../src/modules/database/prisma.service.js';
import { StorageService } from '../src/modules/karya/storage.service.js';

const workerId = '14000000-1400-4000-8000-000000000001';
const foreignUserId = '14000000-1400-4000-8000-000000000002';
const partnerOwnerId = '14000000-1400-4000-8000-000000000003';
const adminId = '14000000-1400-4000-8000-000000000004';
const partnerId = '25000000-2500-4000-8000-000000000001';
const jobId = '36000000-3600-4000-8000-000000000001';
const assignmentId = '47000000-4700-4000-8000-000000000001';
const paymentId = '69000000-6900-4000-8000-000000000001';
const now = new Date('2026-12-04T02:35:00.000Z');
const futureDeadline = new Date(Date.now() + 5 * 86_400_000);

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

describe('Karya signed private upload, payment proof, and worker confirmation (WBS 4.4 / F04)', () => {
  let app: INestApplication<App>;
  let activeActor: 'WORKER' | 'FOREIGN' | 'PARTNER' | 'ADMIN' = 'WORKER';
  let assignmentStatus: AssignmentStatus = 'IN_PROGRESS';
  let deliverableType: 'TEXT' | 'FILE' | 'TEXT_AND_FILE' | 'VIDEO' = 'TEXT_AND_FILE';
  let assignmentWorkerId = workerId;
  let paymentStatus: 'AWAITING' | 'PROOF_SUBMITTED' | 'CONFIRMED' | 'DISPUTED' = 'AWAITING';
  let proofObjectKey: string | null = null;
  let paidClaimedAt: Date | null = null;
  let confirmedAt: Date | null = null;
  let disputeStatus: 'NONE' | 'OPEN' | 'RESOLVED' = 'NONE';
  let recentUploadSignCount = 0;
  let storageConfigured = true;
  let existingObjects: Map<string, { sizeBytes: number; mime: string }>;
  let submissionFileKeys: string[] = [];
  let storedIdem: Map<string, { requestHash: string; resourceId: string }>;
  let statusEvents: Array<{
    id: string;
    assignmentId: string;
    actorId: string | null;
    fromStatus: AssignmentStatus | null;
    toStatus: AssignmentStatus;
    reasonCode: string;
    createdAt: Date;
  }> = [];

  const actorProfiles = () => ({
    WORKER: { authUserId: 'auth-w', profileId: workerId, roles: ['USER'] },
    FOREIGN: { authUserId: 'auth-f', profileId: foreignUserId, roles: ['USER', 'PARTNER'] },
    PARTNER: { authUserId: 'auth-p', profileId: partnerOwnerId, roles: ['PARTNER'] },
    ADMIN: { authUserId: 'auth-a', profileId: adminId, roles: ['ADMIN', 'USER'] },
  });

  const makePaymentRow = () => ({
    id: paymentId,
    assignmentId,
    amountIdr: 25000n,
    status: paymentStatus,
    proofObjectKey,
    paidClaimedAt,
    confirmedAt,
    payerId: partnerOwnerId,
    receiverId: assignmentWorkerId,
    createdAt: now,
    updatedAt: now,
  });

  const makeAssignmentRow = () => ({
    id: assignmentId,
    jobId,
    workerId: assignmentWorkerId,
    status: assignmentStatus,
    titleSnapshot: '20 Deskripsi Produk UMKM (Sandbox)',
    instructionsSnapshot: 'Tulis dan lampirkan dokumen rapi.',
    deliverableTypeSnapshot: deliverableType,
    criteriaSnapshot: 'Minimal 40 kata dan 1 PDF.',
    rewardSnapshot: 25000n,
    deadlineSnapshot: futureDeadline,
    revisionLimitSnapshot: 2,
    paymentCommitmentSnapshot: 'Simulasi pembayaran sandbox maksimal 3 hari kerja.',
    demoOnlySnapshot: true,
    fundingStatusSnapshot: 'SANDBOX_FUNDED',
    revisionsUsed: 0,
    assignedAt: now,
    startedAt: now,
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
    submissions: submissionFileKeys.map((key, idx) => ({
      id: `58000000-5800-4000-8000-00000000000${idx + 1}`,
      assignmentId,
      version: idx + 1,
      textBody: 'Lampiran hasil kerja.',
      submittedAt: now,
      files: [{
        id: `59000000-5900-4000-8000-00000000000${idx + 1}`,
        submissionId: `58000000-5800-4000-8000-00000000000${idx + 1}`,
        objectKey: key,
        mime: 'application/pdf',
        sizeBytes: 102400n,
      }],
      review: null,
    })),
    payment: makePaymentRow(),
    disputes: disputeStatus !== 'NONE'
      ? [{
          id: '70000000-7000-4000-8000-000000000001',
          assignmentId,
          openedBy: workerId,
          previousStatus: 'AWAITING_PAYMENT',
          reason: 'Menunggu verifikasi pembayaran dari mitra.',
          status: disputeStatus,
          resolution: disputeStatus === 'RESOLVED' ? 'Selesai diverifikasi.' : null,
          resolvedBy: disputeStatus === 'RESOLVED' ? adminId : null,
          resolvedAt: disputeStatus === 'RESOLVED' ? now : null,
          createdAt: now,
          updatedAt: now,
          opener: { username: 'pekerja_satu' },
        }]
      : [],
  });

  const mockStorage = {
    isConfigured: vi.fn(() => storageConfigured),
    createSignedUploadUrl: vi.fn((objectKey: string) => {
      if (!storageConfigured) {
        return Promise.reject(new ServiceUnavailableException());
      }
      return Promise.resolve({
        objectKey,
        uploadUrl: `https://storage.example.invalid/upload/sign/pulih-private-uploads/${objectKey}?token=signed-tok`,
        token: 'signed-tok',
        expiresInSeconds: 120,
      });
    }),
    createSignedDownloadUrl: vi.fn((objectKey: string, ttlSeconds: number) => {
      if (!storageConfigured) {
        return Promise.reject(new ServiceUnavailableException());
      }
      return Promise.resolve({
        objectKey,
        downloadUrl: `https://storage.example.invalid/sign/pulih-private-uploads/${objectKey}?token=dl-tok`,
        expiresInSeconds: ttlSeconds,
      });
    }),
    assertObjectValid: vi.fn(
      (
        objectKey: string,
        options: {
          maxBytes: number;
          allowedMimes: ReadonlySet<string>;
          expectedMime?: string;
        },
      ) => {
        if (!storageConfigured) {
          return Promise.reject(new ServiceUnavailableException());
        }
        const meta = existingObjects.get(objectKey);
        if (
          !meta ||
          meta.sizeBytes < 1 ||
          meta.sizeBytes > options.maxBytes ||
          !options.allowedMimes.has(meta.mime) ||
          (options.expectedMime !== undefined && meta.mime !== options.expectedMime)
        ) {
          return Promise.reject(new UnprocessableEntityException());
        }
        return Promise.resolve(meta);
      },
    ),
  };

  const mockTx = {
    $queryRaw: vi.fn().mockImplementation((strings: TemplateStringsArray, ...values: unknown[]) => {
      const sql = strings.join(' ');
      if (sql.includes('FROM pulih_private.job_assignments a')) {
        const id = values[0] as string;
        if (id !== assignmentId) return Promise.resolve([]);
        if (sql.includes('job_payments')) {
          return Promise.resolve([{
            id: assignmentId,
            job_id: jobId,
            worker_id: assignmentWorkerId,
            partner_id: partnerId,
            partner_owner_id: partnerOwnerId,
            status: assignmentStatus,
            reward_snapshot: 25000n,
            payment_id: paymentId,
            payment_amount_idr: 25000n,
            payment_status: paymentStatus,
          }]);
        }
        return Promise.resolve([{
          id: assignmentId,
          job_id: jobId,
          worker_id: assignmentWorkerId,
          partner_id: partnerId,
          partner_owner_id: partnerOwnerId,
          status: assignmentStatus,
          deliverable_type_snapshot: deliverableType,
          reward_snapshot: 25000n,
          deadline_snapshot: futureDeadline,
          revision_limit_snapshot: 2,
          revisions_used: 0,
          started_at: now,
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
    jobAssignment: {
      findUnique: vi.fn().mockImplementation(({ where }: { where: { id: string } }) =>
        Promise.resolve(where.id === assignmentId ? makeAssignmentRow() : null),
      ),
      update: vi.fn().mockImplementation(({ data }: { data: { status?: AssignmentStatus } }) => {
        if (data.status) assignmentStatus = data.status;
        return Promise.resolve(makeAssignmentRow());
      }),
    },
    jobSubmission: {
      findFirst: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockImplementation(({ data }: { data: { files?: { create: Array<{ objectKey: string }> } } }) => {
        for (const f of data.files?.create ?? []) {
          submissionFileKeys.push(f.objectKey);
        }
        return Promise.resolve({});
      }),
    },
    jobSubmissionFile: {
      findFirst: vi.fn().mockImplementation(({ where }: { where: { objectKey: string; submission: { assignmentId: string } } }) => {
        const hit =
          where.submission.assignmentId === assignmentId &&
          submissionFileKeys.includes(where.objectKey);
        return Promise.resolve(hit ? { id: 'file-1', objectKey: where.objectKey } : null);
      }),
    },
    jobPayment: {
      findUnique: vi.fn().mockImplementation(({ where }: { where: { assignmentId: string } }) =>
        Promise.resolve(where.assignmentId === assignmentId ? makePaymentRow() : null),
      ),
      update: vi.fn().mockImplementation(({ data }: { data: { status?: typeof paymentStatus; proofObjectKey?: string; paidClaimedAt?: Date; confirmedAt?: Date } }) => {
        if (data.status) paymentStatus = data.status;
        if (data.proofObjectKey !== undefined) proofObjectKey = data.proofObjectKey;
        if (data.paidClaimedAt !== undefined) paidClaimedAt = data.paidClaimedAt;
        if (data.confirmedAt !== undefined) confirmedAt = data.confirmedAt;
        return Promise.resolve(makePaymentRow());
      }),
    },
    jobDispute: {
      findFirst: vi.fn().mockImplementation(({ where }: { where: { assignmentId: string; status?: 'OPEN' | 'RESOLVED' } }) => {
        const matches =
          where.assignmentId === assignmentId &&
          disputeStatus !== 'NONE' &&
          (!where.status || where.status === disputeStatus);
        return Promise.resolve(matches ? { id: 'dispute-1' } : null);
      }),
    },
    jobStatusEvent: {
      create: vi.fn().mockImplementation(({ data }: { data: { id: string; assignmentId: string; actorId: string | null; fromStatus: AssignmentStatus | null; toStatus: AssignmentStatus; reasonCode: string } }) => {
        const ev = { ...data, createdAt: now };
        statusEvents.push(ev);
        return Promise.resolve(ev);
      }),
    },
    auditLog: {
      count: vi.fn().mockImplementation(() => Promise.resolve(recentUploadSignCount)),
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
      .useValue(mockStorage)
      .compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  beforeEach(() => {
    activeActor = 'WORKER';
    assignmentStatus = 'IN_PROGRESS';
    deliverableType = 'TEXT_AND_FILE';
    assignmentWorkerId = workerId;
    paymentStatus = 'AWAITING';
    proofObjectKey = null;
    paidClaimedAt = null;
    confirmedAt = null;
    disputeStatus = 'NONE';
    recentUploadSignCount = 0;
    storageConfigured = true;
    existingObjects = new Map();
    submissionFileKeys = [];
    storedIdem = new Map();
    statusEvents = [];
    vi.clearAllMocks();
  });

  afterAll(async () => {
    await app.close();
  });

  it('signs private submission upload URLs for owner, enforces MIME/size/deliverable rules, and checks object existence on submit', async () => {
    // Foreign user gets 404
    activeActor = 'FOREIGN';
    await request(app.getHttpServer())
      .post('/api/v1/uploads/sign')
      .set('Authorization', 'Bearer token')
      .send({
        purpose: 'KARYA_SUBMISSION',
        assignmentId,
        fileName: 'hasil.pdf',
        mime: 'application/pdf',
        sizeBytes: 2048,
      })
      .expect(404);

    // Worker rejected for SVG or oversized submission
    activeActor = 'WORKER';
    await request(app.getHttpServer())
      .post('/api/v1/uploads/sign')
      .set('Authorization', 'Bearer token')
      .send({
        purpose: 'KARYA_SUBMISSION',
        assignmentId,
        fileName: 'icon.svg',
        mime: 'image/svg+xml',
        sizeBytes: 1024,
      })
      .expect(422);

    // Valid signed upload for worker
    const signRes = await request(app.getHttpServer())
      .post('/api/v1/uploads/sign')
      .set('Authorization', 'Bearer token')
      .send({
        purpose: 'KARYA_SUBMISSION',
        assignmentId,
        fileName: 'Laporan Hasil V1.pdf',
        mime: 'application/pdf',
        sizeBytes: 102400,
      })
      .expect(201);
    const issuedKey = signRes.body.data.objectKey as string;
    expect(issuedKey).toMatch(
      new RegExp(`^karya/assignments/${assignmentId}/submissions/[0-9a-f-]+-laporan-hasil-v1\\.pdf$`),
    );
    expect(signRes.body.data.maxBytes).toBe(10_485_760);
    expect(signRes.body.data.uploadUrl).toContain(issuedKey);

    // Submitting before uploading object to bucket fails 422 (Satria PR #31 note)
    await request(app.getHttpServer())
      .post(`/api/v1/karya/assignments/${assignmentId}/submissions`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', 'b0000000-b000-4000-8000-000000000001')
      .send({
        textBody: 'Ringkasan kerja.',
        files: [{ objectKey: issuedKey, mime: 'application/pdf', sizeBytes: 102400 }],
      })
      .expect(422);

    // Once object exists in bucket with valid size & MIME, submission succeeds
    existingObjects.set(issuedKey, { sizeBytes: 102400, mime: 'application/pdf' });
    await request(app.getHttpServer())
      .post(`/api/v1/karya/assignments/${assignmentId}/submissions`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', 'b0000000-b000-4000-8000-000000000002')
      .send({
        textBody: 'Ringkasan kerja lengkap.',
        files: [{ objectKey: issuedKey, mime: 'application/pdf', sizeBytes: 102400 }],
      })
      .expect(201);

    // Rate limit enforced (429) once 20 signed uploads reached in window
    recentUploadSignCount = 20;
    await request(app.getHttpServer())
      .post('/api/v1/uploads/sign')
      .set('Authorization', 'Bearer token')
      .send({
        purpose: 'KARYA_SUBMISSION',
        assignmentId,
        fileName: 'extra.pdf',
        mime: 'application/pdf',
        sizeBytes: 1024,
      })
      .expect(429);
  });

  it('accepts private MP4 submissions only for video assignments', async () => {
    const mp4 = { fileName: 'hasil.mp4', mime: 'video/mp4', sizeBytes: 2048 };
    const sign = (file: typeof mp4, purpose = 'KARYA_SUBMISSION') =>
      request(app.getHttpServer())
        .post('/api/v1/uploads/sign')
        .set('Authorization', 'Bearer token')
        .send({ assignmentId, purpose, ...file });
    const submit = (files: Array<{ objectKey: string; mime: string; sizeBytes: number }> = []) =>
      request(app.getHttpServer())
        .post(`/api/v1/karya/assignments/${assignmentId}/submissions`)
        .set('Authorization', 'Bearer token')
        .set('Idempotency-Key', 'b0000000-b000-4000-8000-000000000005')
        .send({ files });

    await sign(mp4).expect(422);
    deliverableType = 'VIDEO';
    await sign({ ...mp4, fileName: 'hasil.pdf', mime: 'application/pdf' }).expect(422);
    await sign({ ...mp4, fileName: 'hasil.pdf' }).expect(422);
    await sign({ ...mp4, sizeBytes: 10_485_761 }).expect(400);
    await submit().expect(422);

    const signed = await sign(mp4).expect(201);
    const objectKey = signed.body.data.objectKey as string;
    const files = [{ objectKey, mime: mp4.mime, sizeBytes: mp4.sizeBytes }];
    expect(objectKey).toMatch(/\/submissions\/[0-9a-f-]+-hasil\.mp4$/);
    expect(signed.body.data.maxBytes).toBe(10_485_760);
    await submit(files).expect(422);
    existingObjects.set(objectKey, { mime: 'application/pdf', sizeBytes: mp4.sizeBytes });
    await submit(files).expect(422);
    existingObjects.set(objectKey, { mime: mp4.mime, sizeBytes: 10_485_761 });
    await submit(files).expect(422);

    existingObjects.set(objectKey, { mime: mp4.mime, sizeBytes: mp4.sizeBytes });
    deliverableType = 'FILE';
    await submit(files).expect(422);
    deliverableType = 'VIDEO';
    await submit(files).expect(201);
    expect(submissionFileKeys).toEqual([objectKey]);

    activeActor = 'PARTNER';
    assignmentStatus = 'AWAITING_PAYMENT';
    await sign(mp4, 'KARYA_PAYMENT_PROOF').expect(422);
  });

  it('runs payment-proof upload -> PROOF_SUBMITTED (not PAID) -> worker confirm-payment -> PAID + CONFIRMED', async () => {
    assignmentStatus = 'AWAITING_PAYMENT';
    paymentStatus = 'AWAITING';

    // Worker cannot confirm payment before proof is submitted (409)
    activeActor = 'WORKER';
    await request(app.getHttpServer())
      .post(`/api/v1/karya/assignments/${assignmentId}/confirm-payment`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', 'b0000000-b000-4000-8000-000000000003')
      .expect(409);

    // Partner rejected 422 when extension does not match declared MIME (spoofing prevention)
    activeActor = 'PARTNER';
    await request(app.getHttpServer())
      .post('/api/v1/uploads/sign')
      .set('Authorization', 'Bearer token')
      .send({
        purpose: 'KARYA_PAYMENT_PROOF',
        assignmentId,
        fileName: 'bukti.zip',
        mime: 'image/png',
        sizeBytes: 256000,
      })
      .expect(422);

    // Partner signs payment proof upload URL
    const proofSignRes = await request(app.getHttpServer())
      .post('/api/v1/uploads/sign')
      .set('Authorization', 'Bearer token')
      .send({
        purpose: 'KARYA_PAYMENT_PROOF',
        assignmentId,
        fileName: 'Bukti Transfer.png',
        mime: 'image/png',
        sizeBytes: 256000,
      })
      .expect(201);
    const issuedProofKey = proofSignRes.body.data.objectKey as string;
    expect(issuedProofKey).toMatch(
      new RegExp(`^karya/assignments/${assignmentId}/payment-proof/[0-9a-f-]+-bukti-transfer\\.png$`),
    );
    expect(proofSignRes.body.data.maxBytes).toBe(5_242_880);

    // Mismatched amount rejected 422
    existingObjects.set(issuedProofKey, { sizeBytes: 256000, mime: 'image/png' });
    await request(app.getHttpServer())
      .post(`/api/v1/karya/assignments/${assignmentId}/payment-proof`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', 'b0000000-b000-4000-8000-000000000004')
      .send({ proofObjectKey: issuedProofKey, amountIdr: '10000' })
      .expect(422);

    // Oversized payment proof (> 5 MiB actual size in bucket) rejected 422
    existingObjects.set(issuedProofKey, { sizeBytes: 6_000_000, mime: 'image/png' });
    await request(app.getHttpServer())
      .post(`/api/v1/karya/assignments/${assignmentId}/payment-proof`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', 'b0000000-b000-4000-8000-000000000011')
      .send({ proofObjectKey: issuedProofKey, amountIdr: '25000' })
      .expect(422);

    // Nonexistent object in bucket rejected 422
    existingObjects.delete(issuedProofKey);
    await request(app.getHttpServer())
      .post(`/api/v1/karya/assignments/${assignmentId}/payment-proof`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', 'b0000000-b000-4000-8000-000000000005')
      .send({ proofObjectKey: issuedProofKey, amountIdr: '25000' })
      .expect(422);

    // Valid payment proof -> PROOF_SUBMITTED (NOT PAID!) and checks Storage before DB lock
    existingObjects.set(issuedProofKey, { sizeBytes: 256000, mime: 'image/png' });
    mockStorage.assertObjectValid.mockClear();
    mockTx.$queryRaw.mockClear();
    const proofKey = 'b0000000-b000-4000-8000-000000000006';
    const proofRes = await request(app.getHttpServer())
      .post(`/api/v1/karya/assignments/${assignmentId}/payment-proof`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', proofKey)
      .send({ proofObjectKey: issuedProofKey, amountIdr: '25000' })
      .expect(201);
    expect(proofRes.body.data.status).toBe('PROOF_SUBMITTED');
    expect(proofRes.body.data.payment.status).toBe('PROOF_SUBMITTED');
    expect(proofRes.body.data.payment.proofObjectKey).toBe(issuedProofKey);
    expect(mockStorage.assertObjectValid.mock.invocationCallOrder[0]).toBeLessThan(
      mockTx.$queryRaw.mock.invocationCallOrder[0] ?? Number.POSITIVE_INFINITY,
    );

    // Partner cannot call confirm-payment (403)
    await request(app.getHttpServer())
      .post(`/api/v1/karya/assignments/${assignmentId}/confirm-payment`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', 'b0000000-b000-4000-8000-000000000007')
      .expect(403);

    // Foreign worker gets 404 on confirm-payment
    activeActor = 'FOREIGN';
    await request(app.getHttpServer())
      .post(`/api/v1/karya/assignments/${assignmentId}/confirm-payment`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', 'b0000000-b000-4000-8000-000000000008')
      .expect(404);

    // Worker confirms receipt -> PAID + CONFIRMED atomically
    activeActor = 'WORKER';
    const confirmKey = 'b0000000-b000-4000-8000-000000000009';
    const confirmRes = await request(app.getHttpServer())
      .post(`/api/v1/karya/assignments/${assignmentId}/confirm-payment`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', confirmKey)
      .expect(201);
    expect(confirmRes.body.data.status).toBe('PAID');
    expect(confirmRes.body.data.payment.status).toBe('CONFIRMED');
    expect(confirmRes.body.data.payment.confirmedAt).not.toBeNull();

    // Idempotent replay succeeds without conflict
    const replayRes = await request(app.getHttpServer())
      .post(`/api/v1/karya/assignments/${assignmentId}/confirm-payment`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', confirmKey)
      .expect(201);
    expect(replayRes.body.data.status).toBe('PAID');

    // Duplicate confirm with new key rejected 409
    await request(app.getHttpServer())
      .post(`/api/v1/karya/assignments/${assignmentId}/confirm-payment`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', 'b0000000-b000-4000-8000-000000000010')
      .expect(409);
  });

  it('guards private signed download URLs to participants and disputed-assignment admins, and fails closed 503 when Storage is unconfigured', async () => {
    const fileKey = `karya/assignments/${assignmentId}/submissions/11111111-2222-4333-8444-555555555555-hasil.pdf`;
    submissionFileKeys = [fileKey];
    proofObjectKey = `karya/assignments/${assignmentId}/payment-proof/11111111-2222-4333-8444-555555555555-bukti.png`;

    // Foreign user gets 404
    activeActor = 'FOREIGN';
    await request(app.getHttpServer())
      .post('/api/v1/uploads/sign-download')
      .set('Authorization', 'Bearer token')
      .send({ assignmentId, objectKey: fileKey })
      .expect(404);

    // Admin without OPEN dispute (including RESOLVED dispute) gets 404
    activeActor = 'ADMIN';
    disputeStatus = 'RESOLVED';
    await request(app.getHttpServer())
      .post('/api/v1/uploads/sign-download')
      .set('Authorization', 'Bearer token')
      .send({ assignmentId, objectKey: fileKey })
      .expect(404);

    // Admin with OPEN dispute gets 201 (TTL 300s)
    disputeStatus = 'OPEN';
    const adminDl = await request(app.getHttpServer())
      .post('/api/v1/uploads/sign-download')
      .set('Authorization', 'Bearer token')
      .send({ assignmentId, objectKey: proofObjectKey })
      .expect(201);
    expect(adminDl.body.data.expiresInSeconds).toBe(300);
    expect(adminDl.body.data.downloadUrl).toContain(proofObjectKey);

    // Worker requesting unregistered objectKey gets 404
    activeActor = 'WORKER';
    await request(app.getHttpServer())
      .post('/api/v1/uploads/sign-download')
      .set('Authorization', 'Bearer token')
      .send({
        assignmentId,
        objectKey: `karya/assignments/${assignmentId}/submissions/forged.pdf`,
      })
      .expect(404);

    // Fails closed 503 when Storage env is unconfigured
    storageConfigured = false;
    await request(app.getHttpServer())
      .post('/api/v1/uploads/sign-download')
      .set('Authorization', 'Bearer token')
      .send({ assignmentId, objectKey: fileKey })
      .expect(503);
  });
});
