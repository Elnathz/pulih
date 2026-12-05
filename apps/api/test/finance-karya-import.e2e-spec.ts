import { type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { vi } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { AuthService } from '../src/modules/auth/auth.service.js';
import { PrismaService } from '../src/modules/database/prisma.service.js';

const workerId = '17000000-1700-4000-8000-000000000001';
const foreignWorkerId = '17000000-1700-4000-8000-000000000002';
const karyaCatId = '9a100000-0000-4000-8000-000000000002';
const salaryCatId = '9a100000-0000-4000-8000-000000000001';
const realPaymentId = '27000000-2700-4000-8000-000000000001';
const realPayment2Id = '27000000-2700-4000-8000-000000000002';
const sandboxPaymentId = '27000000-2700-4000-8000-000000000003';
const unconfirmedPaymentId = '27000000-2700-4000-8000-000000000004';
const foreignPaymentId = '27000000-2700-4000-8000-000000000005';
const zeroAmountPaymentId = '27000000-2700-4000-8000-000000000006';
const now = new Date('2026-12-04T14:00:00.000Z');
const confirmedAt = new Date('2026-12-03T18:30:00.000Z'); // 2026-12-04 in Asia/Jakarta
const testKey = Buffer.alloc(32, 19).toString('base64');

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

interface JobPaymentRecord {
  id: string;
  assignmentId: string;
  amountIdr: bigint;
  status: 'AWAITING' | 'PROOF_SUBMITTED' | 'CONFIRMED' | 'DISPUTED';
  confirmedAt: Date | null;
  receiverId: string;
  assignment: {
    id: string;
    workerId: string;
    status: 'AWAITING_PAYMENT' | 'PROOF_SUBMITTED' | 'PAID' | 'DISPUTED';
    titleSnapshot: string;
    demoOnlySnapshot: boolean;
    fundingStatusSnapshot: 'UNFUNDED' | 'SANDBOX_FUNDED' | 'CONFIRMED';
  };
}

describe('Finance Karya optional import HTTP boundaries (WBS 4.9 / F04+F05)', () => {
  let app: INestApplication<App>;
  let activeActor: 'WORKER' | 'FOREIGN' = 'WORKER';
  let transactions: TransactionRecord[] = [];
  let jobPayments: JobPaymentRecord[] = [];
  let storedIdem: Map<string, { requestHash: string; resourceId: string }>;
  let auditEntries: Array<{ action: string; metadata: unknown }>;
  let prevKey: string | undefined;
  let prevVersion: string | undefined;

  const karyaCategory = {
    id: karyaCatId,
    userId: null,
    code: 'KARYA',
    label: 'Pendapatan Karya',
    direction: 'INCOME' as const,
    isGamblingRelated: false,
    active: true,
    createdAt: now,
  };

  const salaryCategory = {
    id: salaryCatId,
    userId: null,
    code: 'SALARY',
    label: 'Gaji atau Upah',
    direction: 'INCOME' as const,
    isGamblingRelated: false,
    active: true,
    createdAt: now,
  };

  const categories = [karyaCategory, salaryCategory];
  const attachCategory = (row: TransactionRecord) => ({
    ...row,
    category:
      categories.find((c) => c.id === row.categoryId) ?? karyaCategory,
  });

  const mockTx = {
    idempotencyKey: {
      deleteMany: vi.fn().mockResolvedValue({ count: 0 }),
      findUnique: vi.fn(
        ({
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
          const { userId: uid, operation, key } = where.userId_operation_key;
          const found = storedIdem.get(`${uid}:${operation}:${key}`);
          return Promise.resolve(found ?? null);
        },
      ),
      create: vi.fn(
        ({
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
          storedIdem.set(`${data.userId}:${data.operation}:${data.key}`, {
            requestHash: data.requestHash,
            resourceId: data.resourceId,
          });
          return Promise.resolve(data);
        },
      ),
    },
    transactionCategory: {
      findFirst: vi.fn(
        ({
          where,
        }: {
          where: { code?: string; direction?: string; active?: boolean };
        }) => {
          const found = categories.find(
            (c) =>
              (!where.code || c.code === where.code) &&
              (!where.direction || c.direction === where.direction) &&
              (where.active === undefined || c.active === where.active),
          );
          return Promise.resolve(found ?? null);
        },
      ),
      findUnique: vi.fn(({ where }: { where: { id: string } }) => {
        return Promise.resolve(
          categories.find((c) => c.id === where.id) ?? null,
        );
      }),
    },
    jobPayment: {
      findUnique: vi.fn(({ where }: { where: { id: string } }) => {
        return Promise.resolve(
          jobPayments.find((p) => p.id === where.id) ?? null,
        );
      }),
      findMany: vi.fn(
        ({
          where,
        }: {
          where: {
            receiverId?: string;
            status?: string;
            assignment?: { workerId?: string; status?: string };
          };
        }) => {
          const filtered = jobPayments
            .filter((p) => {
              if (where.receiverId && p.receiverId !== where.receiverId) {
                return false;
              }
              if (where.status && p.status !== where.status) return false;
              if (
                where.assignment?.workerId &&
                p.assignment.workerId !== where.assignment.workerId
              ) {
                return false;
              }
              if (
                where.assignment?.status &&
                p.assignment.status !== where.assignment.status
              ) {
                return false;
              }
              return true;
            })
            .sort(
              (a, b) =>
                (b.confirmedAt?.getTime() ?? 0) -
                (a.confirmedAt?.getTime() ?? 0),
            );
          return Promise.resolve(filtered);
        },
      ),
    },
    transaction: {
      findUnique: vi.fn(({ where }: { where: { id: string } }) => {
        const found = transactions.find((t) => t.id === where.id);
        return Promise.resolve(found ? attachCategory(found) : null);
      }),
      findFirst: vi.fn(
        ({
          where,
        }: {
          where: {
            userId?: string;
            sourceType?: string;
            sourceId?: string;
            voidedAt?: null;
          };
        }) => {
          const found = transactions.find(
            (t) =>
              (!where.userId || t.userId === where.userId) &&
              (!where.sourceType || t.sourceType === where.sourceType) &&
              (!where.sourceId || t.sourceId === where.sourceId) &&
              (where.voidedAt === undefined || t.voidedAt === null),
          );
          return Promise.resolve(found ? attachCategory(found) : null);
        },
      ),
      findMany: vi.fn(
        ({
          where,
        }: {
          where: {
            userId?: string;
            sourceType?: string;
            sourceId?: { in?: string[] } | string;
            voidedAt?: null;
            replacementOf?: string;
            occurredOn?: { gte?: Date; lte?: Date };
          };
        }) => {
          const list = transactions
            .filter((t) => {
              if (where.userId && t.userId !== where.userId) return false;
              if (where.sourceType && t.sourceType !== where.sourceType) {
                return false;
              }
              if (typeof where.sourceId === 'string') {
                if (t.sourceId !== where.sourceId) return false;
              } else if (where.sourceId?.in) {
                if (!t.sourceId || !where.sourceId.in.includes(t.sourceId)) {
                  return false;
                }
              }
              if (where.voidedAt === null && t.voidedAt !== null) return false;
              if (
                where.replacementOf !== undefined &&
                t.replacementOf !== where.replacementOf
              ) {
                return false;
              }
              if (
                where.occurredOn?.gte &&
                t.occurredOn.getTime() < where.occurredOn.gte.getTime()
              ) {
                return false;
              }
              if (
                where.occurredOn?.lte &&
                t.occurredOn.getTime() > where.occurredOn.lte.getTime()
              ) {
                return false;
              }
              return true;
            })
            .map(attachCategory);
          return Promise.resolve(list);
        },
      ),
      create: vi.fn(
        ({
          data,
        }: {
          data: {
            id: string;
            userId: string;
            categoryId: string;
            direction: 'INCOME' | 'EXPENSE';
            amountIdr: bigint;
            occurredOn: Date;
            noteCiphertext: string | null;
            sourceType: 'MANUAL' | 'KARYA' | 'DEBT';
            sourceId: string | null;
            replacementOf: string | null;
          };
        }) => {
          // Enforce physical partial unique index transactions_active_source_uidx.
          if (data.sourceId !== null) {
            const clash = transactions.find(
              (t) =>
                t.userId === data.userId &&
                t.sourceType === data.sourceType &&
                t.sourceId === data.sourceId &&
                t.voidedAt === null,
            );
            if (clash) {
              const err = Object.assign(new Error('Unique constraint failed'), {
                code: 'P2002',
              });
              return Promise.reject(err);
            }
          }
          const created: TransactionRecord = {
            ...data,
            voidedAt: null,
            voidReason: null,
            createdAt: new Date(now.getTime() + transactions.length * 1000),
            updatedAt: now,
          };
          transactions.push(created);
          return Promise.resolve(attachCategory(created));
        },
      ),
      update: vi.fn(
        ({
          where,
          data,
        }: {
          where: { id: string };
          data: { voidedAt?: Date; voidReason?: string };
        }) => {
          const target = transactions.find((t) => t.id === where.id);
          if (!target) throw new Error('Transaction not found');
          if (data.voidedAt !== undefined) target.voidedAt = data.voidedAt;
          if (data.voidReason !== undefined) {
            target.voidReason = data.voidReason;
          }
          target.updatedAt = now;
          return Promise.resolve(attachCategory(target));
        },
      ),
    },
    auditLog: {
      create: vi.fn(({ data }: { data: { action: string; metadata: unknown } }) => {
        auditEntries.push({ action: data.action, metadata: data.metadata });
        return Promise.resolve(data);
      }),
    },
    $queryRaw: vi.fn((strings: TemplateStringsArray, ...values: unknown[]) => {
      const sql = strings.join(' ');
      const id = String(values[0]);
      if (sql.includes('FROM pulih_private.job_payments')) {
        const p = jobPayments.find((row) => row.id === id);
        return Promise.resolve(
          p
            ? [
                {
                  id: p.id,
                  assignment_id: p.assignmentId,
                  amount_idr: p.amountIdr,
                  status: p.status,
                  confirmed_at: p.confirmedAt,
                  receiver_id: p.receiverId,
                  worker_id: p.assignment.workerId,
                  assignment_status: p.assignment.status,
                  title_snapshot: p.assignment.titleSnapshot,
                  demo_only_snapshot: p.assignment.demoOnlySnapshot,
                },
              ]
            : [],
        );
      }
      if (sql.includes('FROM pulih_private.transactions')) {
        const t = transactions.find((row) => row.id === id);
        return Promise.resolve(
          t
            ? [
                {
                  id: t.id,
                  user_id: t.userId,
                  direction: t.direction,
                  source_type: t.sourceType,
                  voided_at: t.voidedAt,
                },
              ]
            : [],
        );
      }
      return Promise.resolve([]);
    }),
  };

  const mockClient = {
    ...mockTx,
    $transaction: vi.fn(
      <T>(fn: (tx: typeof mockTx) => Promise<T>): Promise<T> => fn(mockTx),
    ),
  };

  beforeAll(async () => {
    prevKey = process.env.APP_ENCRYPTION_KEY;
    prevVersion = process.env.KEY_VERSION;
    process.env.APP_ENCRYPTION_KEY = testKey;
    process.env.KEY_VERSION = '1';

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue({ getClient: () => mockClient })
      .overrideProvider(AuthService)
      .useValue({
        authenticate: vi.fn(() => {
          const isForeign = activeActor === 'FOREIGN';
          const pid = isForeign ? foreignWorkerId : workerId;
          return Promise.resolve({
            authUserId: isForeign ? 'auth-foreign' : 'auth-worker',
            profile: {
              id: pid,
              status: 'ACTIVE',
              timezone: 'Asia/Jakarta',
              adultConfirmed: true,
              roles: ['USER'],
            },
          });
        }),
        assertEmailVerified: vi.fn(),
        assertRequiredConsents: vi.fn(),
      })
      .compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
    if (prevKey === undefined) delete process.env.APP_ENCRYPTION_KEY;
    else process.env.APP_ENCRYPTION_KEY = prevKey;
    if (prevVersion === undefined) {
      delete process.env.KEY_VERSION;
    } else {
      process.env.KEY_VERSION = prevVersion;
    }
  });

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(now);
    activeActor = 'WORKER';
    transactions = [];
    storedIdem = new Map();
    auditEntries = [];
    jobPayments = [
      {
        id: realPaymentId,
        assignmentId: '37000000-3700-4000-8000-000000000001',
        amountIdr: 150_000n,
        status: 'CONFIRMED',
        confirmedAt,
        receiverId: workerId,
        assignment: {
          id: '37000000-3700-4000-8000-000000000001',
          workerId,
          status: 'PAID',
          titleSnapshot: 'Entri Data Produk UMKM',
          demoOnlySnapshot: false,
          fundingStatusSnapshot: 'CONFIRMED',
        },
      },
      {
        id: realPayment2Id,
        assignmentId: '37000000-3700-4000-8000-000000000002',
        amountIdr: 75_000n,
        status: 'CONFIRMED',
        confirmedAt: new Date('2026-12-04T06:00:00.000Z'),
        receiverId: workerId,
        assignment: {
          id: '37000000-3700-4000-8000-000000000002',
          workerId,
          status: 'PAID',
          titleSnapshot: 'Transkrip Wawancara Riset',
          demoOnlySnapshot: false,
          fundingStatusSnapshot: 'CONFIRMED',
        },
      },
      {
        id: sandboxPaymentId,
        assignmentId: '37000000-3700-4000-8000-000000000003',
        amountIdr: 50_000n,
        status: 'CONFIRMED',
        confirmedAt,
        receiverId: workerId,
        assignment: {
          id: '37000000-3700-4000-8000-000000000003',
          workerId,
          status: 'PAID',
          titleSnapshot: 'Latihan Sandbox Karya',
          demoOnlySnapshot: true,
          fundingStatusSnapshot: 'SANDBOX_FUNDED',
        },
      },
      {
        id: unconfirmedPaymentId,
        assignmentId: '37000000-3700-4000-8000-000000000004',
        amountIdr: 120_000n,
        status: 'PROOF_SUBMITTED',
        confirmedAt: null,
        receiverId: workerId,
        assignment: {
          id: '37000000-3700-4000-8000-000000000004',
          workerId,
          status: 'PROOF_SUBMITTED',
          titleSnapshot: 'Menunggu Konfirmasi Pekerja',
          demoOnlySnapshot: false,
          fundingStatusSnapshot: 'CONFIRMED',
        },
      },
      {
        id: foreignPaymentId,
        assignmentId: '37000000-3700-4000-8000-000000000005',
        amountIdr: 200_000n,
        status: 'CONFIRMED',
        confirmedAt,
        receiverId: foreignWorkerId,
        assignment: {
          id: '37000000-3700-4000-8000-000000000005',
          workerId: foreignWorkerId,
          status: 'PAID',
          titleSnapshot: 'Tugas Milik Pekerja Lain',
          demoOnlySnapshot: false,
          fundingStatusSnapshot: 'CONFIRMED',
        },
      },
      {
        id: zeroAmountPaymentId,
        assignmentId: '37000000-3700-4000-8000-000000000006',
        amountIdr: 0n,
        status: 'CONFIRMED',
        confirmedAt,
        receiverId: workerId,
        assignment: {
          id: '37000000-3700-4000-8000-000000000006',
          workerId,
          status: 'PAID',
          titleSnapshot: 'Pembayaran Nominal Nol',
          demoOnlySnapshot: false,
          fundingStatusSnapshot: 'CONFIRMED',
        },
      },
    ];
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('rejects import when confirmImport is false, Idempotency-Key is missing, payment is sandbox, unconfirmed, or foreign', async () => {
    await request(app.getHttpServer())
      .post(`/api/v1/finance/import-karya/${realPaymentId}`)
      .set('Authorization', 'Bearer token')
      .send({ confirmImport: true })
      .expect(400);

    await request(app.getHttpServer())
      .post(`/api/v1/finance/import-karya/${realPaymentId}`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', '47000000-4700-4000-8000-000000000001')
      .send({ confirmImport: false })
      .expect(422);

    await request(app.getHttpServer())
      .post(`/api/v1/finance/import-karya/${sandboxPaymentId}`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', '47000000-4700-4000-8000-000000000002')
      .send({ confirmImport: true })
      .expect(422);

    await request(app.getHttpServer())
      .post(`/api/v1/finance/import-karya/${unconfirmedPaymentId}`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', '47000000-4700-4000-8000-000000000003')
      .send({ confirmImport: true })
      .expect(409);

    await request(app.getHttpServer())
      .post(`/api/v1/finance/import-karya/${foreignPaymentId}`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', '47000000-4700-4000-8000-000000000004')
      .send({ confirmImport: true })
      .expect(404);

    // Future occurredOn rejected with 422.
    await request(app.getHttpServer())
      .post(`/api/v1/finance/import-karya/${realPaymentId}`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', '47000000-4700-4000-8000-000000000005')
      .send({ confirmImport: true, occurredOn: '2026-12-05' })
      .expect(422);

    expect(transactions).toHaveLength(0);
  });

  it('imports a confirmed real Karya payment once, encrypts note, keeps audit clean, and never duplicates on retry with same or new key', async () => {
    const firstKey = '47000000-4700-4000-8000-000000000010';
    const first = await request(app.getHttpServer())
      .post(`/api/v1/finance/import-karya/${realPaymentId}`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', firstKey)
      .send({ confirmImport: true })
      .expect(201);

    const firstBody = first.body as {
      data: {
        alreadyImported: boolean;
        paymentId: string;
        assignmentId: string;
        transaction: {
          id: string;
          direction: string;
          amountIdr: string;
          occurredOn: string;
          note: string | null;
          sourceType: string;
          sourceId: string | null;
          category: { code: string };
        };
      };
    };

    expect(firstBody.data.alreadyImported).toBe(false);
    expect(firstBody.data.paymentId).toBe(realPaymentId);
    expect(firstBody.data.transaction.direction).toBe('INCOME');
    expect(firstBody.data.transaction.category.code).toBe('KARYA');
    expect(firstBody.data.transaction.amountIdr).toBe('150000');
    expect(firstBody.data.transaction.occurredOn).toBe('2026-12-04');
    expect(firstBody.data.transaction.note).toBe(
      'Impor Karya: Entri Data Produk UMKM',
    );
    expect(firstBody.data.transaction.sourceType).toBe('KARYA');
    expect(firstBody.data.transaction.sourceId).toBe(realPaymentId);
    expect(transactions).toHaveLength(1);
    expect(transactions[0]?.noteCiphertext).not.toContain('Entri Data');

    const auditJson = JSON.stringify(auditEntries);
    expect(auditJson).toContain('finance.karya.imported');
    expect(auditJson).not.toContain('150000');
    expect(auditJson).not.toContain('Entri Data');

    // Retry with SAME key and SAME payload returns existing without duplicating.
    const replay = await request(app.getHttpServer())
      .post(`/api/v1/finance/import-karya/${realPaymentId}`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', firstKey)
      .send({ confirmImport: true })
      .expect(201);

    const replayBody = replay.body as typeof firstBody;
    expect(replayBody.data.alreadyImported).toBe(true);
    expect(replayBody.data.transaction.id).toBe(firstBody.data.transaction.id);
    expect(transactions).toHaveLength(1);

    // Same key with DIFFERENT payload -> 409 Conflict.
    await request(app.getHttpServer())
      .post(`/api/v1/finance/import-karya/${realPaymentId}`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', firstKey)
      .send({ confirmImport: true, note: 'Catatan berubah' })
      .expect(409);

    // Retry with DIFFERENT Idempotency-Key -> source-idempotent, still 1 transaction!
    const retryDifferentKey = await request(app.getHttpServer())
      .post(`/api/v1/finance/import-karya/${realPaymentId}`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', '47000000-4700-4000-8000-000000000011')
      .send({ confirmImport: true })
      .expect(201);

    const retryBody = retryDifferentKey.body as typeof firstBody;
    expect(retryBody.data.alreadyImported).toBe(true);
    expect(retryBody.data.transaction.id).toBe(firstBody.data.transaction.id);
    expect(transactions).toHaveLength(1);

    // Summary reflects the imported income once.
    const summary = await request(app.getHttpServer())
      .get('/api/v1/finance/summary')
      .set('Authorization', 'Bearer token')
      .expect(200);
    expect(
      (summary.body as { data: { totalIncomeIdr: string } }).data
        .totalIncomeIdr,
    ).toBe('150000');

    // GET /finance/import-karya lists own confirmed payments with honest flags and zero foreign leakage.
    const listRes = await request(app.getHttpServer())
      .get('/api/v1/finance/import-karya')
      .set('Authorization', 'Bearer token')
      .expect(200);
    const items = (
      listRes.body as {
        data: Array<{
          paymentId: string;
          demoOnlySnapshot: boolean;
          canImport: boolean;
          importedTransactionId: string | null;
        }>;
      }
    ).data;

    expect(items.map((i) => i.paymentId)).not.toContain(foreignPaymentId);
    expect(items.map((i) => i.paymentId)).not.toContain(unconfirmedPaymentId);
    const realItem = items.find((i) => i.paymentId === realPaymentId);
    const real2Item = items.find((i) => i.paymentId === realPayment2Id);
    const sandboxItem = items.find((i) => i.paymentId === sandboxPaymentId);
    const zeroAmountItem = items.find(
      (i) => i.paymentId === zeroAmountPaymentId,
    );
    expect(realItem?.canImport).toBe(false);
    expect(realItem?.importedTransactionId).toBe(firstBody.data.transaction.id);
    expect(real2Item?.canImport).toBe(true);
    expect(real2Item?.importedTransactionId).toBeNull();
    expect(sandboxItem?.demoOnlySnapshot).toBe(true);
    expect(sandboxItem?.canImport).toBe(false);
    expect(zeroAmountItem?.canImport).toBe(false);
    expect(zeroAmountItem?.importedTransactionId).toBeNull();
  });

  it('forbids replacement when voiding a KARYA transaction and allows clean re-import after plain void', async () => {
    const imported = await request(app.getHttpServer())
      .post(`/api/v1/finance/import-karya/${realPaymentId}`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', '47000000-4700-4000-8000-000000000020')
      .send({ confirmImport: true })
      .expect(201);

    const txId = (
      imported.body as { data: { transaction: { id: string } } }
    ).data.transaction.id;

    // Void WITH replacement on KARYA transaction is rejected (422) to prevent double-counting.
    await request(app.getHttpServer())
      .post(`/api/v1/finance/transactions/${txId}/void`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', '47000000-4700-4000-8000-000000000021')
      .send({
        reason: 'Mau ganti nominal manual',
        replacement: {
          categoryId: salaryCatId,
          direction: 'INCOME',
          amountIdr: '150000',
          occurredOn: '2026-12-04',
        },
      })
      .expect(422);

    // Plain void without replacement succeeds.
    await request(app.getHttpServer())
      .post(`/api/v1/finance/transactions/${txId}/void`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', '47000000-4700-4000-8000-000000000022')
      .send({ reason: 'Salah tanggal impor' })
      .expect(201);

    // Re-import with a new key and explicit date/note creates one fresh active transaction.
    const reimported = await request(app.getHttpServer())
      .post(`/api/v1/finance/import-karya/${realPaymentId}`)
      .set('Authorization', 'Bearer token')
      .set('Idempotency-Key', '47000000-4700-4000-8000-000000000023')
      .send({
        confirmImport: true,
        occurredOn: '2026-12-03',
        note: 'Transfer masuk ke rekening harian',
      })
      .expect(201);

    const reimportedBody = reimported.body as {
      data: {
        alreadyImported: boolean;
        transaction: {
          id: string;
          occurredOn: string;
          note: string | null;
        };
      };
    };

    expect(reimportedBody.data.alreadyImported).toBe(false);
    expect(reimportedBody.data.transaction.id).not.toBe(txId);
    expect(reimportedBody.data.transaction.occurredOn).toBe('2026-12-03');
    expect(reimportedBody.data.transaction.note).toBe(
      'Transfer masuk ke rekening harian',
    );
  });
});
