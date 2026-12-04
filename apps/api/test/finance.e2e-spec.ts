import { type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { vi } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { AuthService } from '../src/modules/auth/auth.service.js';
import { PrismaService } from '../src/modules/database/prisma.service.js';

const userId = '15000000-1500-4000-8000-000000000001';
const foreignUserId = '15000000-1500-4000-8000-000000000002';
const partnerOnlyId = '15000000-1500-4000-8000-000000000003';
const salaryCatId = '9a100000-0000-4000-8000-000000000001';
const essentialsCatId = '9a100000-0000-4000-8000-000000000005';
const gamblingCatId = '9a100000-0000-4000-8000-000000000009';
const now = new Date('2026-12-04T03:20:00.000Z');
const testKey = Buffer.alloc(32, 9).toString('base64');

interface CategoryRecord {
  id: string;
  userId: string | null;
  code: string;
  label: string;
  direction: 'INCOME' | 'EXPENSE';
  isGamblingRelated: boolean;
  active: boolean;
  createdAt: Date;
}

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

describe('Finance ledger HTTP boundaries, ownership, void/replacement, and summary (WBS 4.7 / F05)', () => {
  let app: INestApplication<App>;
  let activeActor: 'USER' | 'FOREIGN' | 'PARTNER_ONLY' = 'USER';
  let categories: CategoryRecord[] = [];
  let transactions: TransactionRecord[] = [];
  let storedIdem: Map<string, { requestHash: string; resourceId: string }>;
  let auditEntries: Array<{ action: string; metadata: unknown }>;
  let prevKey: string | undefined;
  let prevVersion: string | undefined;

  const actorProfiles = () => ({
    USER: { authUserId: 'auth-u1', profileId: userId, roles: ['USER'] },
    FOREIGN: { authUserId: 'auth-u2', profileId: foreignUserId, roles: ['USER'] },
    PARTNER_ONLY: { authUserId: 'auth-p1', profileId: partnerOnlyId, roles: ['PARTNER'] },
  });

  const attachCategory = (tx: TransactionRecord) => {
    const cat = categories.find((c) => c.id === tx.categoryId)!;
    return {
      ...tx,
      category: {
        id: cat.id,
        code: cat.code,
        label: cat.label,
        direction: cat.direction,
        isGamblingRelated: cat.isGamblingRelated,
      },
    };
  };

  const mockTx = {
    $queryRaw: vi.fn().mockImplementation((strings: TemplateStringsArray, ...values: unknown[]) => {
      const sql = strings.join(' ');
      if (sql.includes('FROM pulih_private.transactions')) {
        const id = values[0] as string;
        const found = transactions.find((t) => t.id === id);
        if (!found) return Promise.resolve([]);
        return Promise.resolve([{
          id: found.id,
          user_id: found.userId,
          direction: found.direction,
          source_type: found.sourceType,
          voided_at: found.voidedAt,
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
      findMany: vi.fn().mockImplementation(({ where }: { where?: { direction?: 'INCOME' | 'EXPENSE' } }) =>
        Promise.resolve(
          categories.filter(
            (c) => c.active && (!where?.direction || c.direction === where.direction),
          ),
        ),
      ),
      findUnique: vi.fn().mockImplementation(({ where }: { where: { id: string } }) =>
        Promise.resolve(categories.find((c) => c.id === where.id) ?? null),
      ),
    },
    transaction: {
      findUnique: vi.fn().mockImplementation(({ where }: { where: { id: string } }) => {
        const hit = transactions.find((t) => t.id === where.id);
        return Promise.resolve(hit ? attachCategory(hit) : null);
      }),
      findMany: vi.fn().mockImplementation(({ where, take }: { where?: { userId?: string; voidedAt?: null; direction?: 'INCOME' | 'EXPENSE'; categoryId?: string; replacementOf?: string; occurredOn?: { gte?: Date; lte?: Date } }; take?: number }) => {
        const filtered = transactions
          .filter((t) => {
            if (where?.userId && t.userId !== where.userId) return false;
            if (where && 'voidedAt' in where && where.voidedAt === null && t.voidedAt !== null) return false;
            if (where?.direction && t.direction !== where.direction) return false;
            if (where?.categoryId && t.categoryId !== where.categoryId) return false;
            if (where?.replacementOf && t.replacementOf !== where.replacementOf) return false;
            if (where?.occurredOn?.gte && t.occurredOn.getTime() < where.occurredOn.gte.getTime()) return false;
            if (where?.occurredOn?.lte && t.occurredOn.getTime() > where.occurredOn.lte.getTime()) return false;
            return true;
          })
          .sort((a, b) => b.occurredOn.getTime() - a.occurredOn.getTime());
        const sliced = take !== undefined ? filtered.slice(0, take) : filtered;
        return Promise.resolve(sliced.map(attachCategory));
      }),
      create: vi.fn().mockImplementation(({ data }: { data: Omit<TransactionRecord, 'createdAt' | 'updatedAt' | 'voidedAt' | 'voidReason'> & { sourceType?: 'MANUAL' | 'KARYA' | 'DEBT'; sourceId?: string | null; replacementOf?: string | null } }) => {
        const rec: TransactionRecord = {
          id: data.id,
          userId: data.userId,
          categoryId: data.categoryId,
          direction: data.direction,
          amountIdr: data.amountIdr,
          occurredOn: data.occurredOn,
          noteCiphertext: data.noteCiphertext ?? null,
          sourceType: data.sourceType ?? 'MANUAL',
          sourceId: data.sourceId ?? null,
          voidedAt: null,
          voidReason: null,
          replacementOf: data.replacementOf ?? null,
          createdAt: now,
          updatedAt: now,
        };
        transactions.push(rec);
        return Promise.resolve(attachCategory(rec));
      }),
      update: vi.fn().mockImplementation(({ where, data }: { where: { id: string }; data: { voidedAt?: Date; voidReason?: string } }) => {
        const idx = transactions.findIndex((t) => t.id === where.id);
        const existing = transactions[idx];
        if (!existing) throw new Error('missing transaction');
        const updated: TransactionRecord = {
          ...existing,
          ...(data.voidedAt !== undefined ? { voidedAt: data.voidedAt } : {}),
          ...(data.voidReason !== undefined ? { voidReason: data.voidReason } : {}),
          updatedAt: now,
        };
        transactions[idx] = updated;
        return Promise.resolve(attachCategory(updated));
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
    categories = [
      { id: salaryCatId, userId: null, code: 'SALARY', label: 'Gaji atau Upah', direction: 'INCOME', isGamblingRelated: false, active: true, createdAt: now },
      { id: essentialsCatId, userId: null, code: 'ESSENTIALS', label: 'Kebutuhan Pokok', direction: 'EXPENSE', isGamblingRelated: false, active: true, createdAt: now },
      { id: gamblingCatId, userId: null, code: 'GAMBLING_LOSS', label: 'Pengeluaran Perjudian (Privat)', direction: 'EXPENSE', isGamblingRelated: true, active: true, createdAt: now },
    ];
    transactions = [];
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

  it('blocks pure PARTNER role (403) and lists active finance categories for USER', async () => {
    activeActor = 'PARTNER_ONLY';
    await request(app.getHttpServer())
      .get('/api/v1/finance/categories')
      .set('Authorization', 'Bearer token')
      .expect(403);

    activeActor = 'USER';
    const res = await request(app.getHttpServer())
      .get('/api/v1/finance/categories?direction=EXPENSE')
      .set('Authorization', 'Bearer token')
      .expect(200);
    expect(res.body.data).toHaveLength(2);
    expect(res.body.data.map((c: { code: string }) => c.code)).toEqual([
      'ESSENTIALS',
      'GAMBLING_LOSS',
    ]);
  });

  it('creates encrypted IDR transactions, enforces direction & amount rules, computes deficit summary, and keeps audit free of plaintext notes', async () => {
    // Reject 0 amount (422) and direction mismatch (422)
    await request(app.getHttpServer())
      .post('/api/v1/finance/transactions')
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', 'c0000000-c000-4000-8000-000000000001')
      .send({
        categoryId: salaryCatId,
        direction: 'INCOME',
        amountIdr: '0',
        occurredOn: '2026-12-03',
      })
      .expect(422);

    await request(app.getHttpServer())
      .post('/api/v1/finance/transactions')
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', 'c0000000-c000-4000-8000-000000000002')
      .send({
        categoryId: salaryCatId,
        direction: 'EXPENSE',
        amountIdr: '50000',
        occurredOn: '2026-12-03',
      })
      .expect(422);

    // Create INCOME with note -> note encrypted in DB, decrypted in response, absent from audit
    const incomeKey = 'c0000000-c000-4000-8000-000000000003';
    const incomeRes = await request(app.getHttpServer())
      .post('/api/v1/finance/transactions')
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', incomeKey)
      .send({
        categoryId: salaryCatId,
        direction: 'INCOME',
        amountIdr: '1000000',
        occurredOn: '2026-12-01',
        note: 'Gaji mingguan rahasia',
      })
      .expect(201);
    expect(incomeRes.body.data.amountIdr).toBe('1000000');
    expect(incomeRes.body.data.note).toBe('Gaji mingguan rahasia');
    expect(transactions[0]?.noteCiphertext).not.toContain('rahasia');
    expect(JSON.stringify(auditEntries)).not.toContain('rahasia');

    // Idempotent replay returns same transaction without duplicating
    const replayRes = await request(app.getHttpServer())
      .post('/api/v1/finance/transactions')
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', incomeKey)
      .send({
        categoryId: salaryCatId,
        direction: 'INCOME',
        amountIdr: '1000000',
        occurredOn: '2026-12-01',
        note: 'Gaji mingguan rahasia',
      })
      .expect(201);
    expect(replayRes.body.data.id).toBe(incomeRes.body.data.id);
    expect(transactions).toHaveLength(1);

    // Add EXPENSE + private gambling loss creating deficit
    await request(app.getHttpServer())
      .post('/api/v1/finance/transactions')
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', 'c0000000-c000-4000-8000-000000000004')
      .send({
        categoryId: essentialsCatId,
        direction: 'EXPENSE',
        amountIdr: '900000',
        occurredOn: '2026-12-02',
      })
      .expect(201);

    await request(app.getHttpServer())
      .post('/api/v1/finance/transactions')
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', 'c0000000-c000-4000-8000-000000000005')
      .send({
        categoryId: gamblingCatId,
        direction: 'EXPENSE',
        amountIdr: '350000',
        occurredOn: '2026-12-03',
      })
      .expect(201);

    const summaryRes = await request(app.getHttpServer())
      .get('/api/v1/finance/summary?from=2026-12-01&to=2026-12-04')
      .set('Authorization', 'Bearer token')
      .expect(200);
    expect(summaryRes.body.data.totalIncomeIdr).toBe('1000000');
    expect(summaryRes.body.data.totalExpenseIdr).toBe('1250000');
    expect(summaryRes.body.data.netCashflowIdr).toBe('-250000');
    expect(summaryRes.body.data.isDeficit).toBe(true);
    expect(summaryRes.body.data.gamblingExpenseIdr).toBe('350000');
    expect(summaryRes.body.data.disclaimer).toContain('bukan saldo rekening');
  });

  it('voids and replaces transactions atomically without double-counting, blocks foreign void (404), duplicate void (409), and DEBT void (409)', async () => {
    const createRes = await request(app.getHttpServer())
      .post('/api/v1/finance/transactions')
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', 'c0000000-c000-4000-8000-000000000006')
      .send({
        categoryId: essentialsCatId,
        direction: 'EXPENSE',
        amountIdr: '500000',
        occurredOn: '2026-12-02',
      })
      .expect(201);
    const txId = createRes.body.data.id as string;

    // Foreign user cannot void (404)
    activeActor = 'FOREIGN';
    await request(app.getHttpServer())
      .post(`/api/v1/finance/transactions/${txId}/void`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', 'c0000000-c000-4000-8000-000000000007')
      .send({ reason: 'Mencoba membatalkan milik orang lain' })
      .expect(404);

    // Owner voids with atomic replacement (500000 -> 300000)
    activeActor = 'USER';
    const voidRes = await request(app.getHttpServer())
      .post(`/api/v1/finance/transactions/${txId}/void`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', 'c0000000-c000-4000-8000-000000000008')
      .send({
        reason: 'Salah ketik nominal belanja',
        replacement: {
          categoryId: essentialsCatId,
          direction: 'EXPENSE',
          amountIdr: '300000',
          occurredOn: '2026-12-02',
        },
      })
      .expect(201);
    expect(voidRes.body.data.voided.voidedAt).not.toBeNull();
    expect(voidRes.body.data.replacement.amountIdr).toBe('300000');
    expect(voidRes.body.data.replacement.replacementOf).toBe(txId);

    // Summary counts ONLY replacement (300000), zero double-counting
    const summaryRes = await request(app.getHttpServer())
      .get('/api/v1/finance/summary?from=2026-12-01&to=2026-12-04')
      .set('Authorization', 'Bearer token')
      .expect(200);
    expect(summaryRes.body.data.totalExpenseIdr).toBe('300000');
    expect(summaryRes.body.data.activeCount).toBe(1);

    // Second void conflicts 409
    await request(app.getHttpServer())
      .post(`/api/v1/finance/transactions/${txId}/void`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', 'c0000000-c000-4000-8000-000000000009')
      .send({ reason: 'Mencoba void dua kali' })
      .expect(409);

    // Direct void on DEBT-sourced transaction rejected 409
    transactions.push({
      id: '71000000-7100-4000-8000-000000000001',
      userId,
      categoryId: essentialsCatId,
      direction: 'EXPENSE',
      amountIdr: 200000n,
      occurredOn: new Date('2026-12-03T00:00:00.000Z'),
      noteCiphertext: null,
      sourceType: 'DEBT',
      sourceId: '72000000-7200-4000-8000-000000000001',
      voidedAt: null,
      voidReason: null,
      replacementOf: null,
      createdAt: now,
      updatedAt: now,
    });
    await request(app.getHttpServer())
      .post('/api/v1/finance/transactions/71000000-7100-4000-8000-000000000001/void')
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', 'c0000000-c000-4000-8000-000000000010')
      .send({ reason: 'Coba void pembayaran utang langsung' })
      .expect(409);

    // Idempotent replay of the original void+replacement returns both records without 409
    const voidReplayRes = await request(app.getHttpServer())
      .post(`/api/v1/finance/transactions/${txId}/void`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', 'c0000000-c000-4000-8000-000000000008')
      .send({
        reason: 'Salah ketik nominal belanja',
        replacement: {
          categoryId: essentialsCatId,
          direction: 'EXPENSE',
          amountIdr: '300000',
          occurredOn: '2026-12-02',
        },
      })
      .expect(201);
    expect(voidReplayRes.body.data.voided.id).toBe(txId);
    expect(voidReplayRes.body.data.replacement.id).toBe(
      voidRes.body.data.replacement.id,
    );
  });

  it('lists owner transactions with includeVoided, pagination cursor, owner isolation, idempotency conflict (409), and XSS rejection (422)', async () => {
    // Missing Idempotency-Key -> 400
    await request(app.getHttpServer())
      .post('/api/v1/finance/transactions')
      .set('Authorization', 'Bearer token')
      .send({
        categoryId: salaryCatId,
        direction: 'INCOME',
        amountIdr: '100000',
        occurredOn: '2026-12-01',
      })
      .expect(400);

    // Raw HTML in note -> 422
    await request(app.getHttpServer())
      .post('/api/v1/finance/transactions')
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', 'c0000000-c000-4000-8000-000000000011')
      .send({
        categoryId: salaryCatId,
        direction: 'INCOME',
        amountIdr: '100000',
        occurredOn: '2026-12-01',
        note: '<script>alert(1)</script>',
      })
      .expect(422);

    const idemKey = 'c0000000-c000-4000-8000-000000000012';
    const first = await request(app.getHttpServer())
      .post('/api/v1/finance/transactions')
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', idemKey)
      .send({
        categoryId: salaryCatId,
        direction: 'INCOME',
        amountIdr: '200000',
        occurredOn: '2026-12-01',
      })
      .expect(201);

    // Same Idempotency-Key with different amount -> 409 Conflict
    await request(app.getHttpServer())
      .post('/api/v1/finance/transactions')
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', idemKey)
      .send({
        categoryId: salaryCatId,
        direction: 'INCOME',
        amountIdr: '999000',
        occurredOn: '2026-12-01',
      })
      .expect(409);

    // Second transaction, then void the first one
    await request(app.getHttpServer())
      .post('/api/v1/finance/transactions')
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', 'c0000000-c000-4000-8000-000000000013')
      .send({
        categoryId: essentialsCatId,
        direction: 'EXPENSE',
        amountIdr: '75000',
        occurredOn: '2026-12-02',
      })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/api/v1/finance/transactions/${first.body.data.id}/void`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', 'c0000000-c000-4000-8000-000000000014')
      .send({ reason: 'Duplikat catatan' })
      .expect(201);

    // Default list hides voided rows
    const activeList = await request(app.getHttpServer())
      .get('/api/v1/finance/transactions')
      .set('Authorization', 'Bearer token')
      .expect(200);
    expect(activeList.body.data).toHaveLength(1);
    expect(activeList.body.data[0].amountIdr).toBe('75000');
    expect(activeList.body.meta.nextCursor).toBeNull();

    // includeVoided=true returns both, and limit=1 yields nextCursor
    const fullPage = await request(app.getHttpServer())
      .get('/api/v1/finance/transactions?includeVoided=true&limit=1')
      .set('Authorization', 'Bearer token')
      .expect(200);
    expect(fullPage.body.data).toHaveLength(1);
    expect(typeof fullPage.body.meta.nextCursor).toBe('string');

    // Malformed cursor -> 400
    await request(app.getHttpServer())
      .get('/api/v1/finance/transactions?cursor=bad-cursor')
      .set('Authorization', 'Bearer token')
      .expect(400);

    // Foreign user sees zero rows (anti-IDOR)
    activeActor = 'FOREIGN';
    const foreignList = await request(app.getHttpServer())
      .get('/api/v1/finance/transactions?includeVoided=true')
      .set('Authorization', 'Bearer token')
      .expect(200);
    expect(foreignList.body.data).toHaveLength(0);
  });
});
