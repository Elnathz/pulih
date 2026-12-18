import { type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { vi } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import type { JobAssignmentStatus, JobStatus } from '../src/generated/prisma/enums.js';
import { AuthService } from '../src/modules/auth/auth.service.js';
import { PrismaService } from '../src/modules/database/prisma.service.js';

const workerId = '11000000-1100-4000-8000-000000000001';
const partnerOwnerId = '11000000-1100-4000-8000-000000000002';
const adminId = '11000000-1100-4000-8000-000000000003';
const partnerId = '22000000-2200-4000-8000-000000000001';
const adminOwnedPartnerId = '22000000-2200-4000-8000-000000000002';
const skillId = '8a100000-0000-4000-8000-000000000001';
const partnerRoleId = '99000000-9900-4000-8000-000000000001';
const draftJobId = '33000000-3300-4000-8000-000000000001';
const openJobId = '33000000-3300-4000-8000-000000000002';
const adminOwnedJobId = '33000000-3300-4000-8000-000000000003';
const now = new Date('2026-12-03T14:00:00.000Z');
const futureDeadline = new Date(Date.now() + 7 * 86_400_000);

describe('Karya foundation HTTP boundaries (WBS 4.1 / F04)', () => {
  let app: INestApplication<App>;
  let activeActor: 'USER' | 'PARTNER' | 'ADMIN' = 'USER';
  let partnerStatus: 'PENDING' | 'VERIFIED' | 'SUSPENDED' = 'PENDING';
  let partnerDemoOnly = true;
  let partnerExists = false;
  let draftJobStatus: 'DRAFT' | 'REVIEW' | 'OPEN' | 'CLOSED' | 'CANCELLED' = 'DRAFT';
  let draftJobFunding: 'UNFUNDED' | 'SANDBOX_FUNDED' | 'CONFIRMED' = 'UNFUNDED';
  let draftJobRevision = 1;
  let openJobStatus: 'OPEN' | 'CLOSED' = 'OPEN';
  let draftJobDeadline = futureDeadline;
  let viewerOwnsOpenJob = false;
  let grantedPartnerRoles: Array<{ userId: string; roleId: string }>;
  let storedIdem: Map<string, { requestHash: string; resourceId: string }>;
  let summaryJobs: Array<{ partnerId: string; status: JobStatus }>;
  let summaryAssignments: Array<{ partnerId: string; status: JobAssignmentStatus }>;

  const actorProfiles = () => ({
    USER: {
      authUserId: 'auth-worker',
      profileId: workerId,
      roles: ['USER'],
    },
    PARTNER: {
      authUserId: 'auth-partner',
      profileId: partnerOwnerId,
      roles: ['PARTNER'],
    },
    ADMIN: {
      authUserId: 'auth-admin',
      profileId: adminId,
      roles: ['ADMIN', 'USER'],
    },
  });

  const makePartnerRow = (id = partnerId) => ({
    id,
    ownerId: id === adminOwnedPartnerId ? adminId : partnerOwnerId,
    displayName: id === adminOwnedPartnerId ? 'Mitra Admin' : 'UMKM Sandbox Pulih',
    description: 'Mitra simulasi sandbox untuk pekerjaan penulisan konten.',
    demoOnly: partnerDemoOnly,
    status: id === adminOwnedPartnerId ? 'VERIFIED' : partnerStatus,
    verifiedBy: partnerStatus === 'VERIFIED' ? adminId : null,
    verifiedAt: partnerStatus === 'VERIFIED' ? now : null,
    reviewReasonCode: null,
    createdAt: now,
    updatedAt: now,
    owner: { username: id === adminOwnedPartnerId ? 'admin_satu' : 'mitra_satu' },
  });

  const makeJobRow = (id: string) => {
    const isOpen = id === openJobId;
    const isAdminOwned = id === adminOwnedJobId;
    return {
      id,
      partnerId: isAdminOwned ? adminOwnedPartnerId : partnerId,
      title: isOpen ? '20 Deskripsi Produk UMKM (Sandbox)' : 'Draft Penulisan Artikel Produk',
      description: 'Menulis deskripsi produk singkat dan jelas untuk katalog UMKM.',
      instructions: 'Gunakan Bahasa Indonesia rapi tanpa klaim berlebihan.',
      deliverableType: 'TEXT',
      acceptanceCriteria: '20 deskripsi produk minimal 40 kata per produk.',
      estimatedMinutes: 90,
      rewardIdr: 20000n,
      quota: 5,
      claimedCount: isOpen ? 2 : 0,
      deadlineAt: futureDeadline,
      revisionLimit: 2,
      paymentCommitment: 'Simulasi pembayaran sandbox maksimal 3 hari kerja setelah disetujui.',
      fundingStatus: isOpen ? 'SANDBOX_FUNDED' : draftJobFunding,
      status: isOpen ? openJobStatus : isAdminOwned ? 'REVIEW' : draftJobStatus,
      demoOnly: true,
      revision: isOpen ? 1 : draftJobRevision,
      reviewedBy: isOpen ? adminId : null,
      reviewedAt: isOpen ? now : null,
      reviewReasonCode: null,
      reviewNote: null,
      createdAt: now,
      updatedAt: now,
      partner: {
        ...makePartnerRow(isAdminOwned ? adminOwnedPartnerId : partnerId),
        ...(isOpen && viewerOwnsOpenJob ? { ownerId: workerId } : {}),
      },
      skillRequirements: [
        {
          minLevel: 1,
          skill: { id: skillId, code: 'CONTENT_WRITING', name: 'Penulisan Konten' },
        },
      ],
    };
  };

  const mockTx = {
    $queryRaw: vi.fn().mockImplementation((strings: TemplateStringsArray, ...values: unknown[]) => {
      const sql = strings.join(' ');
      if (sql.includes('UPDATE pulih_private.jobs j')) {
        if (viewerOwnsOpenJob) return Promise.resolve([]);
        return Promise.resolve([{ id: openJobId, reward_idr: 100000n, demo_only: false }]);
      }
      if (sql.includes('FROM pulih_private.partners')) {
        const id = values[0] as string;
        if (id === partnerId) {
          return Promise.resolve([{
            id: partnerId,
            owner_id: partnerOwnerId,
            status: partnerStatus,
            demo_only: partnerDemoOnly,
          }]);
        }
        if (id === adminOwnedPartnerId) {
          return Promise.resolve([{
            id: adminOwnedPartnerId,
            owner_id: adminId,
            status: 'PENDING',
            demo_only: true,
          }]);
        }
        return Promise.resolve([]);
      }
      if (sql.includes('FROM pulih_private.jobs')) {
        const id = values[0] as string;
        if (id === draftJobId) {
          return Promise.resolve([{
            id: draftJobId,
            partner_id: partnerId,
            partner_owner_id: partnerOwnerId,
            partner_status: partnerStatus,
            partner_demo_only: partnerDemoOnly,
            status: draftJobStatus,
            funding_status: draftJobFunding,
            demo_only: true,
            deadline_at: draftJobDeadline,
            revision: draftJobRevision,
          }]);
        }
        if (id === adminOwnedJobId) {
          return Promise.resolve([{
            id: adminOwnedJobId,
            partner_id: adminOwnedPartnerId,
            partner_owner_id: adminId,
            partner_status: 'VERIFIED',
            partner_demo_only: true,
            status: 'REVIEW',
            funding_status: 'UNFUNDED',
            demo_only: true,
            deadline_at: futureDeadline,
            revision: 1,
          }]);
        }
        return Promise.resolve([]);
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
    skill: {
      findMany: vi.fn().mockResolvedValue([
        { id: skillId, code: 'CONTENT_WRITING', name: 'Penulisan Konten', active: true },
      ]),
    },
    role: {
      findUnique: vi.fn().mockResolvedValue({ id: partnerRoleId, code: 'PARTNER' }),
    },
    userRole: {
      upsert: vi.fn().mockImplementation(({ create }: { create: { userId: string; roleId: string } }) => {
        grantedPartnerRoles.push({ userId: create.userId, roleId: create.roleId });
        return Promise.resolve(create);
      }),
    },
    partner: {
      findUnique: vi.fn().mockImplementation(({ where }: { where: { id?: string; ownerId?: string } }) => {
        if (where.ownerId) {
          return Promise.resolve(partnerExists ? makePartnerRow(partnerId) : null);
        }
        if (where.id === partnerId) return Promise.resolve(makePartnerRow(partnerId));
        if (where.id === adminOwnedPartnerId) return Promise.resolve(makePartnerRow(adminOwnedPartnerId));
        return Promise.resolve(null);
      }),
      findMany: vi.fn().mockImplementation(() => Promise.resolve([makePartnerRow(partnerId)])),
      create: vi.fn().mockImplementation(() => {
        partnerExists = true;
        partnerStatus = 'PENDING';
        return Promise.resolve(makePartnerRow(partnerId));
      }),
      update: vi.fn().mockImplementation(({ data }: { data: { status: 'PENDING' | 'VERIFIED' | 'SUSPENDED' } }) => {
        partnerStatus = data.status;
        return Promise.resolve(makePartnerRow(partnerId));
      }),
    },
    profile: {
      findUnique: vi.fn().mockResolvedValue({ showKaryaLevel: false, _count: { dailyCheckins: 6, jobAssignments: 2 } }),
      update: vi.fn().mockResolvedValue({ showKaryaLevel: true, _count: { dailyCheckins: 6, jobAssignments: 2 } }),
    },
    dailyCheckin: {
      count: vi.fn().mockResolvedValue(3),
    },
    job: {
      count: vi.fn(({ where }: { where: { partnerId?: string; status?: JobStatus } }) =>
        Promise.resolve(summaryJobs.filter((job) =>
          (!where.partnerId || job.partnerId === where.partnerId) &&
          (!where.status || job.status === where.status),
        ).length),
      ),
      findMany: vi.fn().mockImplementation(({ where }: { where?: { status?: string } }) => {
        if (where?.status === 'OPEN') {
          return Promise.resolve(
            partnerStatus === 'VERIFIED' && openJobStatus === 'OPEN'
              ? [makeJobRow(openJobId)]
              : [],
          );
        }
        return Promise.resolve([makeJobRow(draftJobId)]);
      }),
      findUnique: vi.fn().mockImplementation(({ where }: { where: { id: string } }) => {
        if (where.id === openJobId) return Promise.resolve(makeJobRow(openJobId));
        if (where.id === draftJobId) return Promise.resolve(makeJobRow(draftJobId));
        if (where.id === adminOwnedJobId) return Promise.resolve(makeJobRow(adminOwnedJobId));
        return Promise.resolve(null);
      }),
      create: vi.fn().mockImplementation(() => Promise.resolve(makeJobRow(draftJobId))),
      update: vi.fn().mockImplementation(({ data }: { data: { status?: typeof draftJobStatus; fundingStatus?: typeof draftJobFunding; revision?: { increment: number } } }) => {
        if (data.status) draftJobStatus = data.status;
        if (data.fundingStatus) draftJobFunding = data.fundingStatus;
        if (data.revision) draftJobRevision += data.revision.increment;
        return Promise.resolve(makeJobRow(draftJobId));
      }),
      updateMany: vi.fn().mockImplementation(() => {
        const count = openJobStatus === 'OPEN' ? 1 : 0;
        openJobStatus = 'CLOSED';
        return Promise.resolve({ count });
      }),
    },
    jobAssignment: {
      findMany: vi.fn().mockResolvedValue([]),
      create: vi.fn(),
      count: vi.fn(({ where }: {
        where: { job?: { partnerId: string }; status?: { in: JobAssignmentStatus[] } };
      }) =>
        Promise.resolve(summaryAssignments.filter((assignment) =>
          (!where.job || assignment.partnerId === where.job.partnerId) &&
          (!where.status || where.status.in.includes(assignment.status)),
        ).length),
      ),
    },
    jobSkillRequirement: {
      deleteMany: vi.fn().mockResolvedValue({ count: 1 }),
      createMany: vi.fn().mockResolvedValue({ count: 1 }),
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
    activeActor = 'USER';
    partnerStatus = 'VERIFIED';
    partnerDemoOnly = true;
    partnerExists = true;
    draftJobStatus = 'DRAFT';
    draftJobFunding = 'UNFUNDED';
    draftJobRevision = 1;
    openJobStatus = 'OPEN';
    draftJobDeadline = futureDeadline;
    viewerOwnsOpenJob = false;
    grantedPartnerRoles = [];
    storedIdem = new Map();
    summaryJobs = [];
    summaryAssignments = [];
    vi.clearAllMocks();
  });

  afterAll(async () => {
    await app.close();
  });

  it('keeps Karya level visibility tied to the authenticated user', async () => {
    const level = await request(app.getHttpServer())
      .get('/api/v1/karya/level').set('Authorization', 'Bearer token').expect(200);
    expect(level.body.data).toMatchObject({ checkinDays: 6, completedAssignments: 2, level: 1, showInCommunity: false });
    await request(app.getHttpServer())
      .put('/api/v1/karya/level/visibility').set('Authorization', 'Bearer token')
      .send({ showInCommunity: true, userId: partnerOwnerId }).expect(400);
    await request(app.getHttpServer())
      .put('/api/v1/karya/level/visibility').set('Authorization', 'Bearer token')
      .send({ showInCommunity: true }).expect(200);
    expect(mockTx.profile.update).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      where: { id: workerId }, data: { showKaryaLevel: true },
    }));
  });

  it('rejects a claim above the worker tier before storing an assignment', async () => {
    const denied = await request(app.getHttpServer())
      .post(`/api/v1/karya/jobs/${openJobId}/claim`).set('Authorization', 'Bearer token')
      .set('Idempotency-Key', '80000000-8000-4000-8000-000000000016').expect(403);
    expect(denied.body.error.code).toBe('KARYA_LEVEL_REQUIRED');
    expect(mockTx.dailyCheckin.count).toHaveBeenCalledWith({ where: { userId: workerId } });
    expect(mockTx.jobAssignment.create).not.toHaveBeenCalled();
    expect(mockTx.idempotencyKey.create).not.toHaveBeenCalled();
  });

  it('marks a job owned by the worker account as unclaimable without exposing the owner id', async () => {
    viewerOwnsOpenJob = true;
    const detail = await request(app.getHttpServer()).get(`/api/v1/karya/jobs/${openJobId}`)
      .set('Authorization', 'Bearer token').expect(200);
    expect(detail.body.data).toMatchObject({ isClaimable: false, ownedByViewer: true });
    expect(detail.body.data.partner).not.toHaveProperty('ownerId');
    await request(app.getHttpServer()).post(`/api/v1/karya/jobs/${openJobId}/claim`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', '80000000-8000-4000-8000-000000000017').expect(403);
    expect(mockTx.dailyCheckin.count).not.toHaveBeenCalled();
    expect(mockTx.jobAssignment.create).not.toHaveBeenCalled();
  });

  it('returns a review with an expired deadline to draft for a deadline-only extension', async () => {
    activeActor = 'PARTNER';
    draftJobStatus = 'REVIEW';
    draftJobDeadline = new Date(Date.now() - 3_600_000);
    const response = await request(app.getHttpServer()).patch(`/api/v1/partner/jobs/${draftJobId}`)
      .set('Authorization', 'Bearer token')
      .send({ revision: draftJobRevision, deadlineAt: futureDeadline.toISOString() }).expect(200);
    expect(response.body.data.status).toBe('DRAFT');
    expect(mockTx.job.update).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ deadlineAt: futureDeadline, status: 'DRAFT', fundingStatus: 'UNFUNDED' }),
    }));
    expect(mockTx.jobAssignment.create).not.toHaveBeenCalled();
  });

  it('scopes a grouped results query to the partner and filters before pagination', async () => {
    activeActor = 'PARTNER';
    await request(app.getHttpServer())
      .get('/api/v1/karya/assignments?roleView=PARTNER&stage=REVIEW&limit=1')
      .set('Authorization', 'Bearer token').expect(200);
    expect(mockTx.jobAssignment.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { job: { partnerId }, AND: [{ status: { in: ['SUBMITTED', 'UNDER_REVIEW'] } }] },
      take: 2,
    }));
  });

  it('summarizes only the authenticated partner jobs and assignments across all pages', async () => {
    activeActor = 'PARTNER';
    summaryJobs = [
      ...Array.from({ length: 51 }, () => ({ partnerId, status: 'OPEN' as const })),
      { partnerId, status: 'DRAFT' },
      { partnerId, status: 'CLOSED' },
      { partnerId: adminOwnedPartnerId, status: 'OPEN' },
    ];
    const ownStatuses: JobAssignmentStatus[] = [
      'ASSIGNED',
      'IN_PROGRESS',
      'REVISION_REQUESTED',
      'SUBMITTED',
      'UNDER_REVIEW',
      'AWAITING_PAYMENT',
      'PAID',
    ];
    summaryAssignments = [
      ...ownStatuses.map((status) => ({ partnerId, status })),
      { partnerId: adminOwnedPartnerId, status: 'IN_PROGRESS' },
      { partnerId: adminOwnedPartnerId, status: 'SUBMITTED' },
    ];

    await request(app.getHttpServer())
      .get('/api/v1/partner/summary')
      .set('Authorization', 'Bearer token')
      .expect('Cache-Control', 'no-store')
      .expect(200, {
        data: {
          totalJobs: 53,
          openJobs: 51,
          inProgressAssignments: 3,
          incomingAssignments: 2,
        },
      });
    expect(mockTx.partner.findUnique).toHaveBeenCalledWith(expect.objectContaining({
      where: { ownerId: partnerOwnerId },
    }));
  });

  it('returns zero summary counts for a partner without jobs', async () => {
    activeActor = 'PARTNER';
    await request(app.getHttpServer())
      .get('/api/v1/partner/summary')
      .set('Authorization', 'Bearer token')
      .expect(200, {
        data: {
          totalJobs: 0,
          openJobs: 0,
          inProgressAssignments: 0,
          incomingAssignments: 0,
        },
      });
  });

  it('rejects summary requests from users without the partner role', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/partner/summary')
      .set('Authorization', 'Bearer token')
      .expect(403);
  });

  it('returns not found for a summary without an owned partner profile', async () => {
    activeActor = 'PARTNER';
    partnerExists = false;
    await request(app.getHttpServer())
      .get('/api/v1/partner/summary')
      .set('Authorization', 'Bearer token')
      .expect(404);
  });

  it('filters partner jobs by status within the authenticated partner', async () => {
    activeActor = 'PARTNER';
    const server = app.getHttpServer();
    const response = await request(server)
      .get('/api/v1/partner/jobs?status=OPEN&limit=1')
      .set('Authorization', 'Bearer token')
      .expect(200);

    expect(response.body.data).toMatchObject([{ id: openJobId, status: 'OPEN' }]);
    expect(mockTx.job.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { partnerId, status: 'OPEN' },
      take: 2,
    }));
    await request(server)
      .get('/api/v1/partner/jobs?status=UNKNOWN')
      .set('Authorization', 'Bearer token')
      .expect(400);
  });

  it('enforces role boundaries between USER, pure PARTNER, and ADMIN', async () => {
    activeActor = 'USER';
    await request(app.getHttpServer())
      .get('/api/v1/partner/jobs')
      .set('Authorization', 'Bearer token')
      .expect(403);
    await request(app.getHttpServer())
      .get('/api/v1/admin/partners')
      .set('Authorization', 'Bearer token')
      .expect(403);

    activeActor = 'PARTNER';
    await request(app.getHttpServer())
      .get('/api/v1/recovery/summary')
      .set('Authorization', 'Bearer token')
      .expect(403);
    await request(app.getHttpServer())
      .get('/api/v1/dashboard')
      .set('Authorization', 'Bearer token')
      .expect(403);
    await request(app.getHttpServer())
      .get('/api/v1/admin/jobs')
      .set('Authorization', 'Bearer token')
      .expect(403);
  });

  it('handles partner application, blocks admin self-verification, grants PARTNER role on APPROVE, and closes OPEN jobs on SUSPEND', async () => {
    partnerExists = false;
    activeActor = 'USER';
    const applyRes = await request(app.getHttpServer())
      .post('/api/v1/partner/profile')
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', '80000000-8000-4000-8000-000000000001')
      .send({
        displayName: 'UMKM Sandbox Pulih',
        description: 'Mitra simulasi sandbox untuk pekerjaan penulisan konten.',
        demoOnly: true,
      })
      .expect(201);
    expect(applyRes.body.data.status).toBe('PENDING');

    // Admin cannot self-verify their own partner
    activeActor = 'ADMIN';
    await request(app.getHttpServer())
      .post(`/api/v1/admin/partners/${adminOwnedPartnerId}/decision`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', '80000000-8000-4000-8000-000000000002')
      .send({ decision: 'APPROVE', reasonCode: 'PARTNER_VERIFIED' })
      .expect(403);

    // Admin approves partner -> VERIFIED + PARTNER role granted
    partnerStatus = 'PENDING';
    const approveRes = await request(app.getHttpServer())
      .post(`/api/v1/admin/partners/${partnerId}/decision`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', '80000000-8000-4000-8000-000000000003')
      .send({ decision: 'APPROVE', reasonCode: 'PARTNER_VERIFIED' })
      .expect(201);
    expect(approveRes.body.data.status).toBe('VERIFIED');
    expect(grantedPartnerRoles).toHaveLength(1);
    expect(grantedPartnerRoles[0]?.userId).toBe(partnerOwnerId);

    // Admin suspends partner -> SUSPENDED + closes open jobs
    const suspendRes = await request(app.getHttpServer())
      .post(`/api/v1/admin/partners/${partnerId}/decision`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', '80000000-8000-4000-8000-000000000004')
      .send({ decision: 'SUSPEND', reasonCode: 'POLICY_VIOLATION' })
      .expect(201);
    expect(suspendRes.body.data.status).toBe('SUSPENDED');
    expect(openJobStatus).toBe('CLOSED');
  });

  it('enforces verified partner gate, deposit text filter, draft-only edits, review submit, and admin funding publish gate', async () => {
    activeActor = 'PARTNER';

    // Unverified partner cannot create draft
    partnerStatus = 'PENDING';
    await request(app.getHttpServer())
      .post('/api/v1/partner/jobs')
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', '80000000-8000-4000-8000-000000000005')
      .send({
        title: 'Menulis 20 Deskripsi Produk UMKM',
        description: 'Menulis deskripsi produk singkat dan jelas untuk katalog UMKM.',
        instructions: 'Gunakan Bahasa Indonesia rapi tanpa klaim berlebihan.',
        deliverableType: 'TEXT',
        acceptanceCriteria: '20 deskripsi produk minimal 40 kata per produk.',
        estimatedMinutes: 90,
        rewardIdr: '20000',
        quota: 5,
        deadlineAt: futureDeadline.toISOString(),
        revisionLimit: 2,
        paymentCommitment: 'Simulasi pembayaran sandbox maksimal 3 hari kerja.',
        demoOnly: true,
        skillRequirements: [{ skillCode: 'CONTENT_WRITING', minLevel: 1 }],
      })
      .expect(403);

    // Verified partner rejected when text asks for deposit
    partnerStatus = 'VERIFIED';
    await request(app.getHttpServer())
      .post('/api/v1/partner/jobs')
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', '80000000-8000-4000-8000-000000000006')
      .send({
        title: 'Kerja Cepat Tanpa Ribet',
        description: 'Pekerja wajib deposit dulu Rp50.000 untuk buka tugas.',
        instructions: 'Transfer biaya pendaftaran sebelum mulai.',
        deliverableType: 'TEXT',
        acceptanceCriteria: 'Selesai tepat waktu.',
        estimatedMinutes: 30,
        rewardIdr: '100000',
        quota: 2,
        deadlineAt: futureDeadline.toISOString(),
        revisionLimit: 1,
        paymentCommitment: 'Langsung bayar.',
        demoOnly: true,
        skillRequirements: [],
      })
      .expect(422);

    // Stale revision rejected 409 on draft edit
    await request(app.getHttpServer())
      .patch(`/api/v1/partner/jobs/${draftJobId}`)
      .set('Authorization', 'Bearer token')
      .send({ revision: 99, title: 'Judul Baru Untuk Draft' })
      .expect(409);

    // Submit review moves DRAFT -> REVIEW
    const submitRes = await request(app.getHttpServer())
      .post(`/api/v1/partner/jobs/${draftJobId}/submit-review`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', '80000000-8000-4000-8000-000000000007')
      .expect(201);
    expect(submitRes.body.data.status).toBe('REVIEW');

    // Cannot edit once in REVIEW (409)
    await request(app.getHttpServer())
      .patch(`/api/v1/partner/jobs/${draftJobId}`)
      .set('Authorization', 'Bearer token')
      .send({ revision: draftJobRevision, title: 'Coba Ubah Saat Review' })
      .expect(409);

    // Admin self-approval blocked 403
    activeActor = 'ADMIN';
    await request(app.getHttpServer())
      .post(`/api/v1/admin/jobs/${adminOwnedJobId}/decision`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', '80000000-8000-4000-8000-000000000008')
      .send({
        decision: 'APPROVE',
        fundingStatus: 'SANDBOX_FUNDED',
        reasonCode: 'FUNDING_VERIFIED',
      })
      .expect(403);

    // Mismatched funding (demoOnly true + CONFIRMED) rejected 422
    await request(app.getHttpServer())
      .post(`/api/v1/admin/jobs/${draftJobId}/decision`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', '80000000-8000-4000-8000-000000000009')
      .send({
        decision: 'APPROVE',
        fundingStatus: 'CONFIRMED',
        reasonCode: 'FUNDING_VERIFIED',
      })
      .expect(422);

    // Valid SANDBOX_FUNDED approval opens the job
    const openRes = await request(app.getHttpServer())
      .post(`/api/v1/admin/jobs/${draftJobId}/decision`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', '80000000-8000-4000-8000-000000000010')
      .send({
        decision: 'APPROVE',
        fundingStatus: 'SANDBOX_FUNDED',
        reasonCode: 'FUNDING_VERIFIED',
      })
      .expect(201);
    expect(openRes.body.data.status).toBe('OPEN');
    expect(openRes.body.data.fundingStatus).toBe('SANDBOX_FUNDED');

    activeActor = 'PARTNER';
    const previousRevision = draftJobRevision;
    const refreshed = await request(app.getHttpServer())
      .patch(`/api/v1/partner/jobs/${draftJobId}`)
      .set('Authorization', 'Bearer token')
      .send({ revision: previousRevision, description: 'Perbarui pengantar pekerjaan.', rewardIdr: '30000' })
      .expect(200);
    expect(refreshed.body.data).toMatchObject({ status: 'DRAFT', revision: previousRevision + 1 });
    expect(mockTx.job.update).toHaveBeenLastCalledWith(expect.objectContaining({
      data: expect.objectContaining({ description: 'Perbarui pengantar pekerjaan.', rewardIdr: 30000n, status: 'DRAFT', fundingStatus: 'UNFUNDED' }),
    }));
    expect(mockTx.auditLog.create).toHaveBeenLastCalledWith(expect.objectContaining({
      data: expect.objectContaining({ metadata: expect.objectContaining({ oldStatus: 'OPEN', newStatus: 'DRAFT' }) }),
    }));

    const resubmitted = await request(app.getHttpServer())
      .post(`/api/v1/partner/jobs/${draftJobId}/submit-review`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', '80000000-8000-4000-8000-000000000013')
      .expect(201);
    expect(resubmitted.body.data.status).toBe('REVIEW');
    activeActor = 'ADMIN';
    await request(app.getHttpServer())
      .post(`/api/v1/admin/jobs/${draftJobId}/decision`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', '80000000-8000-4000-8000-000000000011')
      .send({ decision: 'APPROVE', fundingStatus: 'SANDBOX_FUNDED', reasonCode: 'FUNDING_VERIFIED', revision: previousRevision })
      .expect(409);

    const reopened = await request(app.getHttpServer())
      .post(`/api/v1/admin/jobs/${draftJobId}/decision`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', '80000000-8000-4000-8000-000000000012')
      .send({ decision: 'APPROVE', fundingStatus: 'SANDBOX_FUNDED', reasonCode: 'FUNDING_VERIFIED', revision: refreshed.body.data.revision })
      .expect(201);
    expect(reopened.body.data.status).toBe('OPEN');
  });

  it('lists only OPEN verified funded jobs to workers and hides DRAFT/unfunded jobs with 404', async () => {
    activeActor = 'USER';
    const listRes = await request(app.getHttpServer())
      .get('/api/v1/karya/jobs')
      .set('Authorization', 'Bearer token')
      .expect(200);
    expect(listRes.body.data).toHaveLength(1);
    expect(listRes.body.data[0].id).toBe(openJobId);
    expect(listRes.body.data[0].rewardIdr).toBe('20000');
    expect(listRes.body.data[0].remainingSlots).toBe(3);
    expect(listRes.body.data[0].demoOnly).toBe(true);
    expect(listRes.body.data[0].fundingStatus).toBe('SANDBOX_FUNDED');

    // Draft / unfunded job is hidden (404)
    await request(app.getHttpServer())
      .get(`/api/v1/karya/jobs/${draftJobId}`)
      .set('Authorization', 'Bearer token')
      .expect(404);
  });
});
