import { type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { vi } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { AuthService } from '../src/modules/auth/auth.service.js';
import { PrismaService } from '../src/modules/database/prisma.service.js';

const userId = '16000000-1600-4000-8000-000000000001';
const foreignUserId = '16000000-1600-4000-8000-000000000002';
const debtPaymentCatId = '9a100000-0000-4000-8000-000000000007';
const now = new Date('2026-12-04T13:45:00.000Z');
const testKey = Buffer.alloc(32, 13).toString('base64');

interface TransactionRecord {
  id: string;
  userId: string;
  categoryId: string;
  direction: 'INCOME' | 'EXPENSE';
  amountIdr: bigint;
  occurredOn: Date;
  noteCiphertext: string | null;
  sourceType: 'MANUAL' | 'KARYA' | 'DEBT';
  sourceId: string | null;
  voidedAt: Date | null;
  voidReason: string | null;
  replacementOf: string | null;
  createdAt: Date;
  updatedAt: Date;
}

interface DebtRecord {
  id: string;
  userId: string;
  creditorAliasCiphertext: string;
  initialAmountIdr: bigint;
  outstandingIdr: bigint;
  interestBps: number | null;
  feesIdr: bigint | null;
  dueOn: Date | null;
  status: 'ACTIVE' | 'PAID';
  createdAt: Date;
  updatedAt: Date;
}

interface DebtPaymentRecord {
  id: string;
  debtId: string;
  transactionId: string;
  principalIdr: bigint;
  interestIdr: bigint;
  feeIdr: bigint;
  paidOn: Date;
  voidedAt: Date | null;
  voidReason: string | null;
  createdAt: Date;
}

interface GoalRecord {
  id: string;
  userId: string;
  name: string;
  targetIdr: bigint;
  status: 'ACTIVE' | 'ARCHIVED';
  createdAt: Date;
  updatedAt: Date;
}

interface GoalAllocationRecord {
  id: string;
  goalId: string;
  userId: string;
  amountIdr: bigint;
  allocatedOn: Date;
  voidedAt: Date | null;
  voidReason: string | null;
  createdAt: Date;
}

describe('Finance debts, atomic payments, projections, and goals HTTP boundaries (WBS 4.8 / F05)', () => {
  let app: INestApplication<App>;
  let activeActor: 'USER' | 'FOREIGN' = 'USER';
  let transactions: TransactionRecord[] = [];
  let debts: DebtRecord[] = [];
  let debtPayments: DebtPaymentRecord[] = [];
  let goals: GoalRecord[] = [];
  let goalAllocations: GoalAllocationRecord[] = [];
  let storedIdem: Map<string, { requestHash: string; resourceId: string }>;
  let auditEntries: Array<{ action: string; metadata: unknown }>;
  let prevKey: string | undefined;
  let prevVersion: string | undefined;

  const debtCategory = {
    id: debtPaymentCatId,
    userId: null,
    code: 'DEBT_PAYMENT',
    label: 'Pembayaran Utang',
    direction: 'EXPENSE' as const,
    isGamblingRelated: false,
    active: true,
    createdAt: now,
  };

  const attachDebtPayments = (debt: DebtRecord) => ({
    ...debt,
    payments: debtPayments
      .filter((p) => p.debtId === debt.id)
      .sort((a, b) => b.paidOn.getTime() - a.paidOn.getTime()),
  });

  const attachGoalAllocations = (goal: GoalRecord) => ({
    ...goal,
    allocations: goalAllocations
      .filter((a) => a.goalId === goal.id)
      .sort((a, b) => b.allocatedOn.getTime() - a.allocatedOn.getTime()),
  });

  const mockTx = {
    $queryRaw: vi.fn().mockImplementation((strings: TemplateStringsArray, ...values: unknown[]) => {
      const sql = strings.join(' ');
      if (sql.includes('FROM pulih_private.debts')) {
        const id = values[0] as string;
        const found = debts.find((d) => d.id === id);
        if (!found) return Promise.resolve([]);
        return Promise.resolve([{
          id: found.id,
          user_id: found.userId,
          initial_amount_idr: found.initialAmountIdr,
          outstanding_idr: found.outstandingIdr,
          status: found.status,
        }]);
      }
      if (sql.includes('FROM pulih_private.financial_goals')) {
        const id = values[0] as string;
        const found = goals.find((g) => g.id === id);
        if (!found) return Promise.resolve([]);
        return Promise.resolve([{
          id: found.id,
          user_id: found.userId,
          status: found.status,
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
    transactionCategory: {
      findFirst: vi.fn().mockImplementation(({ where }: { where?: { code?: string; userId?: null; active?: boolean } }) => {
        if (where?.code === 'DEBT_PAYMENT') return Promise.resolve(debtCategory);
        return Promise.resolve(null);
      }),
    },
    transaction: {
      findMany: vi.fn().mockImplementation(({ where }: { where?: { userId?: string; voidedAt?: null; occurredOn?: { gte?: Date; lte?: Date } } }) => {
        const filtered = transactions.filter((t) => {
          if (where?.userId && t.userId !== where.userId) return false;
          if (where && 'voidedAt' in where && where.voidedAt === null && t.voidedAt !== null) return false;
          if (where?.occurredOn?.gte && t.occurredOn.getTime() < where.occurredOn.gte.getTime()) return false;
          if (where?.occurredOn?.lte && t.occurredOn.getTime() > where.occurredOn.lte.getTime()) return false;
          return true;
        });
        return Promise.resolve(filtered.map((t) => ({ ...t, category: debtCategory })));
      }),
      create: vi.fn().mockImplementation(({ data }: { data: Omit<TransactionRecord, 'createdAt' | 'updatedAt' | 'voidedAt' | 'voidReason'> }) => {
        const rec: TransactionRecord = {
          ...data,
          voidedAt: null,
          voidReason: null,
          createdAt: now,
          updatedAt: now,
        };
        transactions.push(rec);
        return Promise.resolve({ ...rec, category: debtCategory });
      }),
      update: vi.fn().mockImplementation(({ where, data }: { where: { id: string }; data: { voidedAt?: Date; voidReason?: string } }) => {
        const idx = transactions.findIndex((t) => t.id === where.id);
        const existing = transactions[idx]!;
        const updated = { ...existing, ...data, updatedAt: now };
        transactions[idx] = updated;
        return Promise.resolve({ ...updated, category: debtCategory });
      }),
    },
    debt: {
      findMany: vi.fn().mockImplementation(({ where }: { where?: { userId?: string; status?: 'ACTIVE' | 'PAID' } }) =>
        Promise.resolve(
          debts
            .filter((d) => (!where?.userId || d.userId === where.userId) && (!where?.status || d.status === where.status))
            .map(attachDebtPayments),
        ),
      ),
      findUnique: vi.fn().mockImplementation(({ where }: { where: { id: string } }) => {
        const hit = debts.find((d) => d.id === where.id);
        return Promise.resolve(hit ? attachDebtPayments(hit) : null);
      }),
      create: vi.fn().mockImplementation(({ data }: { data: Omit<DebtRecord, 'createdAt' | 'updatedAt' | 'status'> & { status?: 'ACTIVE' | 'PAID' } }) => {
        const rec: DebtRecord = {
          ...data,
          status: data.status ?? 'ACTIVE',
          createdAt: now,
          updatedAt: now,
        };
        debts.push(rec);
        return Promise.resolve(attachDebtPayments(rec));
      }),
      update: vi.fn().mockImplementation(({ where, data }: { where: { id: string }; data: Partial<DebtRecord> }) => {
        const idx = debts.findIndex((d) => d.id === where.id);
        const updated = { ...debts[idx]!, ...data, updatedAt: now };
        debts[idx] = updated;
        return Promise.resolve(attachDebtPayments(updated));
      }),
    },
    debtPayment: {
      findUnique: vi.fn().mockImplementation(({ where }: { where: { id: string } }) =>
        Promise.resolve(debtPayments.find((p) => p.id === where.id) ?? null),
      ),
      findMany: vi.fn().mockImplementation(({ where }: { where?: { debtId?: string; voidedAt?: null } }) =>
        Promise.resolve(
          debtPayments.filter((p) => {
            if (where?.debtId && p.debtId !== where.debtId) return false;
            if (where && 'voidedAt' in where && where.voidedAt === null && p.voidedAt !== null) return false;
            return true;
          }),
        ),
      ),
      create: vi.fn().mockImplementation(({ data }: { data: Omit<DebtPaymentRecord, 'createdAt' | 'voidedAt' | 'voidReason'> }) => {
        const rec: DebtPaymentRecord = {
          ...data,
          voidedAt: null,
          voidReason: null,
          createdAt: now,
        };
        debtPayments.push(rec);
        return Promise.resolve(rec);
      }),
      update: vi.fn().mockImplementation(({ where, data }: { where: { id: string }; data: Partial<DebtPaymentRecord> }) => {
        const idx = debtPayments.findIndex((p) => p.id === where.id);
        const updated = { ...debtPayments[idx]!, ...data };
        debtPayments[idx] = updated;
        return Promise.resolve(updated);
      }),
    },
    financialGoal: {
      findMany: vi.fn().mockImplementation(({ where }: { where?: { userId?: string; status?: 'ACTIVE' | 'ARCHIVED' } }) =>
        Promise.resolve(
          goals
            .filter((g) => (!where?.userId || g.userId === where.userId) && (!where?.status || g.status === where.status))
            .map(attachGoalAllocations),
        ),
      ),
      findUnique: vi.fn().mockImplementation(({ where }: { where: { id: string } }) => {
        const hit = goals.find((g) => g.id === where.id);
        return Promise.resolve(hit ? attachGoalAllocations(hit) : null);
      }),
      create: vi.fn().mockImplementation(({ data }: { data: Omit<GoalRecord, 'createdAt' | 'updatedAt' | 'status'> & { status?: 'ACTIVE' | 'ARCHIVED' } }) => {
        const rec: GoalRecord = {
          ...data,
          status: data.status ?? 'ACTIVE',
          createdAt: now,
          updatedAt: now,
        };
        goals.push(rec);
        return Promise.resolve(attachGoalAllocations(rec));
      }),
      update: vi.fn().mockImplementation(({ where, data }: { where: { id: string }; data: Partial<GoalRecord> }) => {
        const idx = goals.findIndex((g) => g.id === where.id);
        const updated = { ...goals[idx]!, ...data, updatedAt: now };
        goals[idx] = updated;
        return Promise.resolve(attachGoalAllocations(updated));
      }),
    },
    goalAllocation: {
      findUnique: vi.fn().mockImplementation(({ where }: { where: { id: string } }) =>
        Promise.resolve(goalAllocations.find((a) => a.id === where.id) ?? null),
      ),
      create: vi.fn().mockImplementation(({ data }: { data: Omit<GoalAllocationRecord, 'createdAt' | 'voidedAt' | 'voidReason'> }) => {
        const rec: GoalAllocationRecord = {
          ...data,
          voidedAt: null,
          voidReason: null,
          createdAt: now,
        };
        goalAllocations.push(rec);
        return Promise.resolve(rec);
      }),
      update: vi.fn().mockImplementation(({ where, data }: { where: { id: string }; data: Partial<GoalAllocationRecord> }) => {
        const idx = goalAllocations.findIndex((a) => a.id === where.id);
        const updated = { ...goalAllocations[idx]!, ...data };
        goalAllocations[idx] = updated;
        return Promise.resolve(updated);
      }),
    },
    auditLog: {
      create: vi.fn().mockImplementation(({ data }: { data: { action: string; metadata: unknown } }) => {
        auditEntries.push({ action: data.action, metadata: data.metadata });
        return Promise.resolve({});
      }),
    },
  };

  beforeAll(async () => {
    prevKey = process.env.APP_ENCRYPTION_KEY;
    prevVersion = process.env.KEY_VERSION;
    process.env.APP_ENCRYPTION_KEY = testKey;
    process.env.KEY_VERSION = '1';

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(AuthService)
      .useValue({
        authenticate: vi.fn().mockImplementation(() => ({
          authUserId: activeActor === 'USER' ? 'auth-u1' : 'auth-u2',
          profile: {
            id: activeActor === 'USER' ? userId : foreignUserId,
            status: 'ACTIVE',
            timezone: 'Asia/Jakarta',
            adultConfirmed: true,
            roles: ['USER'],
          },
        })),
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
    transactions = [];
    debts = [];
    debtPayments = [];
    goals = [];
    goalAllocations = [];
    storedIdem = new Map();
    auditEntries = [];
    vi.clearAllMocks();
  });

  afterAll(async () => {
    await app.close();
    if (prevKey === undefined) delete process.env.APP_ENCRYPTION_KEY;
    else process.env.APP_ENCRYPTION_KEY = prevKey;
    if (prevVersion === undefined) delete process.env.KEY_VERSION;
    else process.env.KEY_VERSION = prevVersion;
  });

  it('creates encrypted debt, records atomic single-expense payment reducing only principal, voids payment with locked recalculation, and projects payoff honestly', async () => {
    const createRes = await request(app.getHttpServer())
      .post('/api/v1/finance/debts')
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', 'd0000000-d000-4000-8000-000000000001')
      .send({
        creditorAlias: 'Koperasi Karyawan Rahasia',
        initialAmountIdr: '6000000',
        dueOn: '2027-08-01',
      })
      .expect(201);
    const debtId = createRes.body.data.id as string;
    expect(createRes.body.data.creditorAlias).toBe('Koperasi Karyawan Rahasia');
    expect(createRes.body.data.outstandingIdr).toBe('6000000');
    expect(debts[0]?.creditorAliasCiphertext).not.toContain('Rahasia');
    expect(JSON.stringify(auditEntries)).not.toContain('Rahasia');

    // Projection Rp6,000,000 / Rp750,000 = 8 months without interest (PRD AC-05)
    const projRes = await request(app.getHttpServer())
      .get(`/api/v1/finance/debts/${debtId}/projection?monthlyAllocationIdr=750000`)
      .set('Authorization', 'Bearer token')
      .expect(200);
    expect(projRes.body.data.estimatedMonths).toBe(8);
    expect(projRes.body.data.projectionKind).toBe('PRINCIPAL_ONLY_NO_INTEREST');
    expect(projRes.body.data.isEstimate).toBe(true);

    // Budget deficit projection surfaces honest negative available cash + referral
    const deficitRes = await request(app.getHttpServer())
      .get(
        `/api/v1/finance/debts/${debtId}/projection?monthlyIncomeIdr=3000000&essentialsIdr=2600000&reserveIdr=300000&mandatoryObligationsIdr=400000`,
      )
      .set('Authorization', 'Bearer token')
      .expect(200);
    expect(deficitRes.body.data.isDeficit).toBe(true);
    expect(deficitRes.body.data.availableIdr).toBe('-300000');
    expect(deficitRes.body.data.estimatedMonths).toBeNull();
    expect(deficitRes.body.data.supportReferral).not.toBeNull();

    // Reject principal > outstanding (422)
    await request(app.getHttpServer())
      .post(`/api/v1/finance/debts/${debtId}/payments`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', 'd0000000-d000-4000-8000-000000000002')
      .send({
        principalIdr: '6000001',
        interestIdr: '0',
        feeIdr: '0',
        paidOn: '2026-12-04',
      })
      .expect(422);

    // Foreign user cannot pay or project (404)
    activeActor = 'FOREIGN';
    await request(app.getHttpServer())
      .get(`/api/v1/finance/debts/${debtId}/projection?monthlyAllocationIdr=750000`)
      .set('Authorization', 'Bearer token')
      .expect(404);
    await request(app.getHttpServer())
      .post(`/api/v1/finance/debts/${debtId}/payments`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', 'd0000000-d000-4000-8000-000000000003')
      .send({ principalIdr: '100000', paidOn: '2026-12-04' })
      .expect(404);

    // Pay 6,000,000 principal + 100,000 interest + 25,000 fee -> 1 EXPENSE tx (6,125,000), debt PAID
    activeActor = 'USER';
    const payKey = 'd0000000-d000-4000-8000-000000000004';
    const payRes = await request(app.getHttpServer())
      .post(`/api/v1/finance/debts/${debtId}/payments`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', payKey)
      .send({
        principalIdr: '6000000',
        interestIdr: '100000',
        feeIdr: '25000',
        paidOn: '2026-12-04',
      })
      .expect(201);
    expect(payRes.body.data.debt.status).toBe('PAID');
    expect(payRes.body.data.debt.outstandingIdr).toBe('0');
    expect(transactions).toHaveLength(1);
    expect(transactions[0]?.amountIdr).toBe(6_125_000n);
    expect(transactions[0]?.sourceType).toBe('DEBT');

    // Replay with same key returns same payment without duplicating
    const replayPay = await request(app.getHttpServer())
      .post(`/api/v1/finance/debts/${debtId}/payments`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', payKey)
      .send({
        principalIdr: '6000000',
        interestIdr: '100000',
        feeIdr: '25000',
        paidOn: '2026-12-04',
      })
      .expect(201);
    expect(replayPay.body.data.payment.id).toBe(payRes.body.data.payment.id);
    expect(transactions).toHaveLength(1);

    // Paying already PAID debt conflicts 409
    await request(app.getHttpServer())
      .post(`/api/v1/finance/debts/${debtId}/payments`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', 'd0000000-d000-4000-8000-000000000005')
      .send({ principalIdr: '10000', paidOn: '2026-12-04' })
      .expect(409);

    // Void payment atomically voids transaction and recalculates outstanding -> ACTIVE (6,000,000)
    const paymentId = payRes.body.data.payment.id as string;
    const voidRes = await request(app.getHttpServer())
      .post(`/api/v1/finance/debts/${debtId}/payments/${paymentId}/void`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', 'd0000000-d000-4000-8000-000000000006')
      .send({ reason: 'Salah input nominal pelunasan' })
      .expect(201);
    expect(voidRes.body.data.debt.status).toBe('ACTIVE');
    expect(voidRes.body.data.debt.outstandingIdr).toBe('6000000');
    expect(transactions[0]?.voidedAt).not.toBeNull();

    const summaryRes = await request(app.getHttpServer())
      .get('/api/v1/finance/summary?from=2026-12-01&to=2026-12-04')
      .set('Authorization', 'Bearer token')
      .expect(200);
    expect(summaryRes.body.data.totalExpenseIdr).toBe('0');
  });

  it('manages financial goals and actual allocations separately from expense transactions with over-target display capping and voiding', async () => {
    const goalRes = await request(app.getHttpServer())
      .post('/api/v1/finance/goals')
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', 'd0000000-d000-4000-8000-000000000007')
      .send({ name: 'Dana Darurat Keluarga', targetIdr: '3000000' })
      .expect(201);
    const goalId = goalRes.body.data.id as string;
    expect(goalRes.body.data.disclaimer).toContain('bukan saldo rekening');

    // Allocate 3,600,000 (> target) -> displayPercent 100, rawPercent 120, ZERO expense transactions created
    const allocRes = await request(app.getHttpServer())
      .post(`/api/v1/finance/goals/${goalId}/allocations`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', 'd0000000-d000-4000-8000-000000000008')
      .send({ amountIdr: '3600000', allocatedOn: '2026-12-04' })
      .expect(201);
    expect(allocRes.body.data.goal.displayPercent).toBe(100);
    expect(allocRes.body.data.goal.rawPercent).toBe(120);
    expect(allocRes.body.data.goal.isTargetReached).toBe(true);
    expect(transactions).toHaveLength(0);

    // Foreign user gets 404
    activeActor = 'FOREIGN';
    await request(app.getHttpServer())
      .post(`/api/v1/finance/goals/${goalId}/allocations`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', 'd0000000-d000-4000-8000-000000000009')
      .send({ amountIdr: '100000', allocatedOn: '2026-12-04' })
      .expect(404);

    // Owner voids allocation -> allocated drops back to 0, then archives goal
    activeActor = 'USER';
    const allocId = allocRes.body.data.allocation.id as string;
    const voidAllocRes = await request(app.getHttpServer())
      .post(`/api/v1/finance/goals/${goalId}/allocations/${allocId}/void`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', 'd0000000-d000-4000-8000-000000000010')
      .send({ reason: 'Koreksi alokasi dana' })
      .expect(201);
    expect(voidAllocRes.body.data.goal.allocatedTotalIdr).toBe('0');
    expect(voidAllocRes.body.data.goal.displayPercent).toBe(0);

    const archiveRes = await request(app.getHttpServer())
      .patch(`/api/v1/finance/goals/${goalId}`)
      .set('Authorization', 'Bearer token')
      .send({ status: 'ARCHIVED' })
      .expect(200);
    expect(archiveRes.body.data.status).toBe('ARCHIVED');

    // Cannot allocate to archived goal (409)
    await request(app.getHttpServer())
      .post(`/api/v1/finance/goals/${goalId}/allocations`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', 'd0000000-d000-4000-8000-000000000011')
      .send({ amountIdr: '100000', allocatedOn: '2026-12-04' })
      .expect(409);
  });
});
