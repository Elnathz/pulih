import {
  ForbiddenException,
  UnauthorizedException,
  type INestApplication,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { AuthService } from '../src/modules/auth/auth.service.js';
import { PrismaService } from '../src/modules/database/prisma.service.js';

const USER_A_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const USER_B_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const PRO_USER_ID = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const ADMIN_ID = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';

const PRO_SANDBOX_ID = 'f0600001-0000-4000-8000-000000000001';
const PRO_OWNED_ID = 'f0600001-0000-4000-8000-000000000009';
const SLOT_1_ID = 'f0600002-0000-4000-8000-000000000001';
const SLOT_2_ID = 'f0600002-0000-4000-8000-000000000002';

const KEY_BOOK_1 = '11111111-1111-4111-8111-111111111111';
const KEY_BOOK_2 = '22222222-2222-4222-8222-222222222222';
const KEY_CANCEL = '33333333-3333-4333-8333-333333333333';
const KEY_RESCHEDULE = '44444444-4444-4444-8444-444444444444';
const KEY_CONFIRM = '55555555-5555-4555-8555-555555555555';
const KEY_COMPLETE = '66666666-6666-4666-8666-666666666666';

function makeInMemoryConsultationPrisma() {
  const futureStart1 = new Date(Date.now() + 24 * 3_600_000);
  const futureEnd1 = new Date(futureStart1.getTime() + 45 * 60_000);
  const futureStart2 = new Date(Date.now() + 48 * 3_600_000);
  const futureEnd2 = new Date(futureStart2.getTime() + 45 * 60_000);

  const professionals = new Map([
    [
      PRO_SANDBOX_ID,
      {
        id: PRO_SANDBOX_ID,
        userId: null as string | null,
        displayName: 'Raka Pratama (Sandbox Konselor)',
        category: 'COUNSELOR' as const,
        specialties: ['Pemulihan kebiasaan digital'],
        serviceScope: 'Simulasi sesi pengenalan awal.',
        bio: 'Profil sintetis untuk uji demo TECHCOMFEST 2027.',
        demoOnly: true,
        verificationStatus: 'VERIFIED' as const,
        active: true,
      },
    ],
    [
      PRO_OWNED_ID,
      {
        id: PRO_OWNED_ID,
        userId: PRO_USER_ID as string | null,
        displayName: 'Nadia Sari (Sandbox Perencana)',
        category: 'FINANCIAL_ADVISOR' as const,
        specialties: ['Restrukturisasi cicilan'],
        serviceScope: 'Simulasi penataan ulang anggaran.',
        bio: 'Profil sintetis berpemilik akun profesional.',
        demoOnly: true,
        verificationStatus: 'VERIFIED' as const,
        active: true,
      },
    ],
  ]);

  const slots = new Map([
    [
      SLOT_1_ID,
      {
        id: SLOT_1_ID,
        professionalId: PRO_SANDBOX_ID,
        startsAt: futureStart1,
        endsAt: futureEnd1,
        kind: 'FREE_INTRO' as 'FREE_INTRO' | 'PAID_EXTERNAL',
        feeIdr: null as bigint | null,
        status: 'OPEN' as 'OPEN' | 'HELD' | 'BOOKED' | 'CLOSED',
        demoOnly: true,
      },
    ],
    [
      SLOT_2_ID,
      {
        id: SLOT_2_ID,
        professionalId: PRO_SANDBOX_ID,
        startsAt: futureStart2,
        endsAt: futureEnd2,
        kind: 'FREE_INTRO' as 'FREE_INTRO' | 'PAID_EXTERNAL',
        feeIdr: null as bigint | null,
        status: 'OPEN' as 'OPEN' | 'HELD' | 'BOOKED' | 'CLOSED',
        demoOnly: true,
      },
    ],
  ]);

  const appointments = new Map<
    string,
    {
      id: string;
      slotId: string;
      professionalId: string;
      userId: string;
      status:
        | 'REQUESTED'
        | 'CONFIRMED'
        | 'COMPLETED'
        | 'REJECTED'
        | 'CANCELLED'
        | 'NO_SHOW'
        | 'EXPIRED';
      demoOnly: boolean;
      noteCiphertext: string | null;
      cancelReason: string | null;
      supersedesId: string | null;
      requestedAt: Date;
      confirmedAt: Date | null;
      cancelledAt: Date | null;
      completedAt: Date | null;
      expiresAt: Date | null;
      createdAt: Date;
    }
  >();

  const idempotency = new Map<
    string,
    {
      userId: string;
      operation: string;
      key: string;
      requestHash: string;
      resourceId: string;
      expiresAt: Date;
    }
  >();

  const auditLogs: Array<Record<string, unknown>> = [];

  const hydrateAppointment = (row: ReturnType<typeof appointments.get>) => {
    if (!row) return null;
    const slot = slots.get(row.slotId);
    const professional = professionals.get(row.professionalId);
    if (!slot || !professional) return null;
    return {
      ...row,
      slot,
      professional: {
        id: professional.id,
        userId: professional.userId,
        displayName: professional.displayName,
        category: professional.category,
        demoOnly: professional.demoOnly,
      },
      conversation: null,
    };
  };

  const client = {
    $queryRaw: vi.fn(async (_strings: TemplateStringsArray, slotId: string) => {
      const slot = slots.get(slotId);
      if (!slot) return [];
      const professional = professionals.get(slot.professionalId);
      if (!professional) return [];
      return [
        {
          id: slot.id,
          professional_id: slot.professionalId,
          professional_user_id: professional.userId,
          professional_active: professional.active,
          professional_verified: professional.verificationStatus === 'VERIFIED',
          professional_demo_only: professional.demoOnly,
          starts_at: slot.startsAt,
          ends_at: slot.endsAt,
          status: slot.status,
          demo_only: slot.demoOnly,
        },
      ];
    }),
    consent: {
      findMany: vi
        .fn()
        .mockResolvedValue([{ purpose: 'terms' }, { purpose: 'privacy' }]),
    },
    professional: {
      findMany: vi.fn(async () =>
        [...professionals.values()]
          .filter((item) => item.active && item.verificationStatus === 'VERIFIED')
          .map((item) => ({
            ...item,
            verifiedAt: new Date(),
            slots: [...slots.values()]
              .filter(
                (slot) =>
                  slot.professionalId === item.id &&
                  slot.status === 'OPEN' &&
                  slot.startsAt.getTime() > Date.now(),
              )
              .map((slot) => ({ id: slot.id })),
          })),
      ),
      findUnique: vi.fn(
        async ({ where }: { where: { id?: string; userId?: string } }) => {
          if (where.id) return professionals.get(where.id) ?? null;
          if (where.userId) {
            return (
              [...professionals.values()].find(
                (item) => item.userId === where.userId,
              ) ?? null
            );
          }
          return null;
        },
      ),
    },
    availabilitySlot: {
      findMany: vi.fn(
        async ({ where }: { where: { professionalId: string } }) =>
          [...slots.values()]
            .filter(
              (slot) =>
                slot.professionalId === where.professionalId &&
                slot.status === 'OPEN' &&
                slot.startsAt.getTime() > Date.now(),
            )
            .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime()),
      ),
      findFirst: vi.fn(
        async ({
          where,
        }: {
          where: {
            professionalId: string;
            startsAt: { lt: Date };
            endsAt: { gt: Date };
          };
        }) =>
          [...slots.values()].find(
            (slot) =>
              slot.professionalId === where.professionalId &&
              slot.status !== 'CLOSED' &&
              slot.startsAt < where.startsAt.lt &&
              slot.endsAt > where.endsAt.gt,
          ) ?? null,
      ),
      create: vi.fn(
        async ({
          data,
        }: {
          data: {
            id?: string;
            professionalId: string;
            startsAt: Date;
            endsAt: Date;
            kind: 'FREE_INTRO' | 'PAID_EXTERNAL';
            feeIdr: bigint | null;
            status: 'OPEN';
            demoOnly: boolean;
          };
        }) => {
          const id = data.id ?? 'f0600002-0000-4000-8000-000000000099';
          const created = { ...data, id };
          slots.set(id, created);
          return created;
        },
      ),
      update: vi.fn(
        async ({
          where,
          data,
        }: {
          where: { id: string };
          data: { status: 'OPEN' | 'HELD' | 'BOOKED' | 'CLOSED' };
        }) => {
          const slot = slots.get(where.id);
          if (!slot) throw new Error('missing slot');
          slot.status = data.status;
          return slot;
        },
      ),
      updateMany: vi.fn(
        async ({
          where,
          data,
        }: {
          where: { id: string; status?: 'HELD' };
          data: { status: 'OPEN' | 'HELD' | 'BOOKED' | 'CLOSED' };
        }) => {
          const slot = slots.get(where.id);
          if (!slot) return { count: 0 };
          if (where.status && slot.status !== where.status) return { count: 0 };
          slot.status = data.status;
          return { count: 1 };
        },
      ),
    },
    appointment: {
      findUnique: vi.fn(async ({ where }: { where: { id: string } }) =>
        hydrateAppointment(appointments.get(where.id)),
      ),
      findMany: vi.fn(
        async ({
          where,
        }: {
          where: {
            status?: 'REQUESTED';
            expiresAt?: { lte: Date };
            professionalId?: string;
            OR?: Array<
              | { userId?: string }
              | { demoOnly?: boolean; professional?: { userId: string | null } }
            >;
          };
        }) => {
          if (where.status === 'REQUESTED' && where.expiresAt?.lte) {
            const cutoff = where.expiresAt.lte.getTime();
            return [...appointments.values()]
              .filter(
                (row) =>
                  row.status === 'REQUESTED' &&
                  row.expiresAt !== null &&
                  row.expiresAt.getTime() <= cutoff &&
                  (!where.professionalId ||
                    row.professionalId === where.professionalId),
              )
              .map((row) => hydrateAppointment(row));
          }
          const orList = where.OR ?? [];
          const userClause = orList.find((entry) => 'userId' in entry) as
            | { userId: string }
            | undefined;
          const adminSandboxClause = orList.some(
            (entry) => 'demoOnly' in entry && entry.demoOnly === true,
          );
          const uid = userClause?.userId;
          return [...appointments.values()]
            .filter((row) => {
              const professional = professionals.get(row.professionalId);
              if (row.userId === uid || professional?.userId === uid) {
                return true;
              }
              if (
                adminSandboxClause &&
                row.demoOnly &&
                professional?.userId === null
              ) {
                return true;
              }
              return false;
            })
            .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
            .map((row) => hydrateAppointment(row));
        },
      ),
      updateMany: vi.fn(
        async ({
          where,
          data,
        }: {
          where: { id: string; status: 'REQUESTED' };
          data: { status: 'EXPIRED' };
        }) => {
          const row = appointments.get(where.id);
          if (!row || row.status !== where.status) return { count: 0 };
          row.status = data.status;
          return { count: 1 };
        },
      ),
      create: vi.fn(
        async ({
          data,
        }: {
          data: {
            id: string;
            slotId: string;
            professionalId: string;
            userId: string;
            status: 'REQUESTED';
            demoOnly: boolean;
            noteCiphertext: string | null;
            supersedesId?: string | null;
            requestedAt: Date;
            expiresAt: Date | null;
          };
        }) => {
          const row = {
            ...data,
            cancelReason: null,
            supersedesId: data.supersedesId ?? null,
            confirmedAt: null,
            cancelledAt: null,
            completedAt: null,
            createdAt: data.requestedAt,
          };
          appointments.set(row.id, row);
          return hydrateAppointment(row);
        },
      ),
      update: vi.fn(
        async ({
          where,
          data,
        }: {
          where: { id: string };
          data: Partial<{
            status:
              | 'REQUESTED'
              | 'CONFIRMED'
              | 'COMPLETED'
              | 'CANCELLED';
            confirmedAt: Date;
            cancelledAt: Date;
            completedAt: Date;
            cancelReason: string | null;
          }>;
        }) => {
          const row = appointments.get(where.id);
          if (!row) throw new Error('missing appointment');
          Object.assign(row, data);
          return hydrateAppointment(row);
        },
      ),
    },
    conversation: {
      findUnique: vi.fn(async () => null),
      create: vi.fn(async ({ data }: { data: { id: string } }) => data),
      updateMany: vi.fn(async () => ({ count: 0 })),
    },
    idempotencyKey: {
      deleteMany: vi.fn(async () => ({ count: 0 })),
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
          const { userId, operation, key } = where.userId_operation_key;
          return idempotency.get(`${userId}:${operation}:${key}`) ?? null;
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
            expiresAt: Date;
          };
        }) => {
          idempotency.set(
            `${data.userId}:${data.operation}:${data.key}`,
            data,
          );
          return data;
        },
      ),
    },
    auditLog: {
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        auditLogs.push(data);
        return data;
      }),
    },
    $transaction: vi.fn(
      async <T>(fn: (tx: typeof client) => Promise<T>): Promise<T> =>
        fn(client),
    ),
  };

  return {
    getClient: () => client,
    appointments,
    slots,
    auditLogs,
  };
}

describe('F06 Consultation Sandbox E2E (D-038)', () => {
  let app: INestApplication;
  let store: ReturnType<typeof makeInMemoryConsultationPrisma>;

  beforeAll(async () => {
    process.env.APP_ENCRYPTION_KEY = Buffer.alloc(32, 31).toString('base64');
    process.env.KEY_VERSION = '1';
    process.env.CONSENT_CURRENT_VERSIONS = JSON.stringify({
      terms: '2026-11-30-v1',
      privacy: '2026-12-07-v2',
    });

    store = makeInMemoryConsultationPrisma();

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue({ getClient: store.getClient })
      .overrideProvider(AuthService)
      .useValue({
        authenticate: vi.fn(async (token: string) => {
          if (token === 'user-a') {
            return {
              authUserId: USER_A_ID,
              profile: {
                id: USER_A_ID,
                username: 'usera',
                timezone: 'Asia/Jakarta',
                locale: 'id',
                status: 'ACTIVE',
                adultConfirmed: true,
                hideStreak: false,
                roles: ['USER'],
              },
              hasRequiredConsents: true,
            };
          }
          if (token === 'user-b') {
            return {
              authUserId: USER_B_ID,
              profile: {
                id: USER_B_ID,
                username: 'userb',
                timezone: 'Asia/Jakarta',
                locale: 'id',
                status: 'ACTIVE',
                adultConfirmed: true,
                hideStreak: false,
                roles: ['USER'],
              },
              hasRequiredConsents: true,
            };
          }
          if (token === 'pro-user') {
            return {
              authUserId: PRO_USER_ID,
              profile: {
                id: PRO_USER_ID,
                username: 'pro_nadia',
                timezone: 'Asia/Jakarta',
                locale: 'id',
                status: 'ACTIVE',
                adultConfirmed: true,
                hideStreak: false,
                roles: ['USER', 'PROFESSIONAL'],
              },
              hasRequiredConsents: true,
            };
          }
          if (token === 'admin-user') {
            return {
              authUserId: ADMIN_ID,
              profile: {
                id: ADMIN_ID,
                username: 'admin_pulih',
                timezone: 'Asia/Jakarta',
                locale: 'id',
                status: 'ACTIVE',
                adultConfirmed: true,
                hideStreak: false,
                roles: ['USER', 'ADMIN'],
              },
              hasRequiredConsents: true,
            };
          }
          throw new UnauthorizedException();
        }),
        assertEmailVerified: async () => undefined,
        assertRequiredConsents: async (profileId: string) => {
          if (!profileId) throw new ForbiddenException();
        },
      })
      .compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('lists Sandbox professionals and open slots with explicit Sandbox disclaimers', async () => {
    const http = request(app.getHttpServer() as App);
    const pros = await http
      .get('/api/v1/professionals')
      .set('Authorization', 'Bearer user-a')
      .expect(200);

    expect(pros.body.data).toHaveLength(2);
    expect(pros.body.data[0].demoOnly).toBe(true);
    expect(pros.body.data[0].sandboxNotice).toContain('Mode Sandbox Terlabel');
    expect(pros.body.data[0].nonClinicalNotice).toContain('bukan layanan medis');

    const slots = await http
      .get(`/api/v1/professionals/${PRO_SANDBOX_ID}/slots`)
      .set('Authorization', 'Bearer user-a')
      .expect(200);
    expect(slots.body.data).toHaveLength(2);
    expect(slots.body.data[0].id).toBe(SLOT_1_ID);
  });

  it('books, prevents double booking, encrypts note, reschedules atomically, confirms, and completes', async () => {
    const http = request(app.getHttpServer() as App);
    const secretNote = 'Saya ingin diskusi langkah awal mengatur dorongan malam.';

    const booked = await http
      .post('/api/v1/appointments')
      .set('Authorization', 'Bearer user-a')
      .set('Idempotency-Key', KEY_BOOK_1)
      .send({ slotId: SLOT_1_ID, note: secretNote })
      .expect(201);

    const firstId = booked.body.data.id as string;
    expect(booked.body.data.status).toBe('REQUESTED');
    expect(booked.body.data.demoOnly).toBe(true);
    expect(booked.body.data.note).toBe(secretNote);

    const storedFirst = store.appointments.get(firstId);
    expect(storedFirst?.noteCiphertext).toBeTruthy();
    expect(storedFirst?.noteCiphertext).not.toContain('dorongan');
    expect(JSON.stringify(store.auditLogs)).not.toContain('dorongan');

    const replay = await http
      .post('/api/v1/appointments')
      .set('Authorization', 'Bearer user-a')
      .set('Idempotency-Key', KEY_BOOK_1)
      .send({ slotId: SLOT_1_ID, note: secretNote })
      .expect(201);
    expect(replay.body.data.id).toBe(firstId);

    await http
      .post('/api/v1/appointments')
      .set('Authorization', 'Bearer user-a')
      .set('Idempotency-Key', KEY_BOOK_1)
      .send({ slotId: SLOT_2_ID, note: secretNote })
      .expect(409);

    await http
      .post('/api/v1/appointments')
      .set('Authorization', 'Bearer user-b')
      .set('Idempotency-Key', KEY_BOOK_2)
      .send({ slotId: SLOT_1_ID })
      .expect(409);

    await http
      .post(`/api/v1/appointments/${firstId}/cancel`)
      .set('Authorization', 'Bearer user-b')
      .set('Idempotency-Key', KEY_CANCEL)
      .send({ reason: 'Bukan milik saya' })
      .expect(404);

    const rescheduled = await http
      .post(`/api/v1/appointments/${firstId}/reschedule`)
      .set('Authorization', 'Bearer user-a')
      .set('Idempotency-Key', KEY_RESCHEDULE)
      .send({ newSlotId: SLOT_2_ID, note: 'Pindah ke slot kedua.' })
      .expect(201);

    const secondId = rescheduled.body.data.id as string;
    expect(rescheduled.body.data.supersedesId).toBe(firstId);
    expect(store.slots.get(SLOT_1_ID)?.status).toBe('OPEN');
    expect(store.appointments.get(firstId)?.status).toBe('CANCELLED');

    const confirmed = await http
      .post(`/api/v1/appointments/${secondId}/confirm`)
      .set('Authorization', 'Bearer admin-user')
      .set('Idempotency-Key', KEY_CONFIRM)
      .expect(200);
    expect(confirmed.body.data.status).toBe('CONFIRMED');
    expect(store.slots.get(SLOT_2_ID)?.status).toBe('BOOKED');

    const completed = await http
      .post(`/api/v1/appointments/${secondId}/complete`)
      .set('Authorization', 'Bearer admin-user')
      .set('Idempotency-Key', KEY_COMPLETE)
      .expect(200);
    expect(completed.body.data.status).toBe('COMPLETED');
  });

  it('allows verified professional to publish non-overlapping slots and rejects overlaps', async () => {
    const http = request(app.getHttpServer() as App);
    const startsAt = new Date(Date.now() + 72 * 3_600_000).toISOString();
    const endsAt = new Date(Date.now() + 73 * 3_600_000).toISOString();

    await http
      .post('/api/v1/professional/slots')
      .set('Authorization', 'Bearer pro-user')
      .send({ startsAt, endsAt, kind: 'FREE_INTRO' })
      .expect(201);

    await http
      .post('/api/v1/professional/slots')
      .set('Authorization', 'Bearer pro-user')
      .send({ startsAt, endsAt, kind: 'FREE_INTRO' })
      .expect(409);
  });

  it('allows ADMIN to replenish Sandbox slots, list Sandbox appointments, and lazily sweeps expired HELD slots', async () => {
    const http = request(app.getHttpServer() as App);
    const startsAt = new Date(Date.now() + 96 * 3_600_000).toISOString();
    const endsAt = new Date(Date.now() + 97 * 3_600_000).toISOString();

    const adminSlot = await http
      .post('/api/v1/professional/slots')
      .set('Authorization', 'Bearer admin-user')
      .send({
        professionalId: PRO_SANDBOX_ID,
        startsAt,
        endsAt,
        kind: 'FREE_INTRO',
      })
      .expect(201);
    const createdSlotId = adminSlot.body.data.id as string;
    expect(adminSlot.body.data.demoOnly).toBe(true);

    await http
      .post('/api/v1/professional/slots')
      .set('Authorization', 'Bearer admin-user')
      .send({
        professionalId: PRO_OWNED_ID,
        startsAt: new Date(Date.now() + 120 * 3_600_000).toISOString(),
        endsAt: new Date(Date.now() + 121 * 3_600_000).toISOString(),
        kind: 'FREE_INTRO',
      })
      .expect(403);

    const held = await http
      .post('/api/v1/appointments')
      .set('Authorization', 'Bearer user-a')
      .set('Idempotency-Key', '77777777-7777-4777-8777-777777777777')
      .send({ slotId: createdSlotId })
      .expect(201);
    const heldId = held.body.data.id as string;

    const adminQueue = await http
      .get('/api/v1/appointments')
      .set('Authorization', 'Bearer admin-user')
      .expect(200);
    expect(
      (adminQueue.body.data as Array<{ id: string }>).some(
        (item) => item.id === heldId,
      ),
    ).toBe(true);

    const heldRow = store.appointments.get(heldId);
    if (heldRow) {
      heldRow.expiresAt = new Date(Date.now() - 60_000);
    }

    const slotsAfterExpiry = await http
      .get(`/api/v1/professionals/${PRO_SANDBOX_ID}/slots`)
      .set('Authorization', 'Bearer user-b')
      .expect(200);
    expect(
      (slotsAfterExpiry.body.data as Array<{ id: string }>).some(
        (slot) => slot.id === createdSlotId,
      ),
    ).toBe(true);
    expect(store.appointments.get(heldId)?.status).toBe('EXPIRED');

    await http
      .post('/api/v1/appointments')
      .set('Authorization', 'Bearer user-b')
      .set('Idempotency-Key', '88888888-8888-4888-8888-888888888888')
      .send({ slotId: createdSlotId })
      .expect(201);
  });
});
