import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  HttpException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client.js';
import type {
  DebtStatus,
  FinancialGoalStatus,
  JobAssignmentStatus,
  JobPaymentStatus,
  TransactionDirection,
  TransactionSourceType,
} from '../../generated/prisma/enums.js';
import { PrismaService } from '../database/prisma.service.js';
import { civilDate, dateLabel, localToday } from '../recovery/recovery-date.js';
import {
  decryptDebtCreditorAlias,
  decryptFinanceNote,
  decryptPaydayNote,
  encryptDebtCreditorAlias,
  encryptFinanceNote,
  encryptPaydayNote,
  financeRequestHash,
} from './finance-crypto.js';
import {
  computePaydayProgress,
  computePaydayWindow,
  MAX_PAYDAY_ITEMS,
  PAYDAY_DISCLAIMER,
  resolveCycleMonth,
} from './payday-rules.js';
import {
  assertOccurredOnAllowed,
  buildDefaultKaryaImportNote,
  computeDebtProjection,
  computeFinanceSummary,
  computeGoalProgress,
  decodeFinanceCursor,
  encodeFinanceCursor,
  FINANCE_GOAL_DISCLAIMER,
  FINANCE_SUMMARY_DISCLAIMER,
  parseNonNegativeIdr,
  parsePositiveIdr,
  resolveFinanceRange,
  sanitizeFinanceText,
} from './finance-rules.js';
import type {
  CreateDebtDto,
  CreateFinancialGoalDto,
  CreateTransactionDto,
  DebtItemDto,
  DebtPaymentActionResultDto,
  DebtPaymentItemDto,
  DebtProjectionDto,
  DebtProjectionQueryDto,
  FinanceCategoriesQueryDto,
  FinanceCategoryItemDto,
  FinanceDebtsQueryDto,
  FinanceGoalsQueryDto,
  FinanceKaryaImportItemDto,
  FinanceSummaryDto,
  FinanceSummaryQueryDto,
  FinanceTransactionItemDto,
  FinanceTransactionListEnvelopeDto,
  FinanceTransactionsQueryDto,
  FinancialGoalItemDto,
  GoalAllocationActionResultDto,
  GoalAllocationItemDto,
  ImportKaryaPaymentDto,
  ImportKaryaPaymentResultDto,
  PaydayOverviewDto,
  PaydayPlanItemDto,
  PaydayQueryDto,
  RecordDebtPaymentDto,
  RecordGoalAllocationDto,
  TogglePaydayItemDto,
  UpdateFinancialGoalDto,
  UpsertPaydayPlanDto,
  VoidFinanceRecordDto,
  VoidTransactionDto,
  VoidTransactionResultDto,
} from './finance.dto.js';

const idempotencyLifetime = 86_400_000;

export interface FinanceActor {
  profileId: string;
  timezone: string;
  requestId: string;
}

interface TransactionRow {
  id: string;
  userId: string;
  categoryId: string;
  direction: TransactionDirection;
  amountIdr: bigint;
  occurredOn: Date;
  noteCiphertext: string | null;
  sourceType: TransactionSourceType;
  sourceId: string | null;
  voidedAt: Date | null;
  voidReason: string | null;
  replacementOf: string | null;
  createdAt: Date;
  updatedAt: Date;
  category: {
    id: string;
    code: string;
    label: string;
    direction: TransactionDirection;
    isGamblingRelated: boolean;
  };
}

interface LockedTransactionRow {
  id: string;
  user_id: string;
  direction: TransactionDirection;
  source_type: TransactionSourceType;
  voided_at: Date | null;
}

interface LockedDebtRow {
  id: string;
  user_id: string;
  initial_amount_idr: bigint;
  outstanding_idr: bigint;
  status: DebtStatus;
}

interface LockedGoalRow {
  id: string;
  user_id: string;
  status: FinancialGoalStatus;
}

interface LockedJobPaymentImportRow {
  id: string;
  assignment_id: string;
  amount_idr: bigint;
  status: JobPaymentStatus;
  confirmed_at: Date | null;
  receiver_id: string;
  worker_id: string;
  assignment_status: JobAssignmentStatus;
  title_snapshot: string;
  demo_only_snapshot: boolean;
}

interface DebtPaymentRow {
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

interface DebtRow {
  id: string;
  userId: string;
  creditorAliasCiphertext: string;
  initialAmountIdr: bigint;
  outstandingIdr: bigint;
  interestBps: number | null;
  feesIdr: bigint | null;
  dueOn: Date | null;
  status: DebtStatus;
  createdAt: Date;
  updatedAt: Date;
  payments: DebtPaymentRow[];
}

interface GoalAllocationRow {
  id: string;
  goalId: string;
  userId: string;
  amountIdr: bigint;
  allocatedOn: Date;
  voidedAt: Date | null;
  voidReason: string | null;
  createdAt: Date;
}

interface GoalRow {
  id: string;
  userId: string;
  name: string;
  targetIdr: bigint;
  status: FinancialGoalStatus;
  createdAt: Date;
  updatedAt: Date;
  allocations: GoalAllocationRow[];
}

const debtInclude = {
  payments: {
    orderBy: [{ paidOn: 'desc' }, { createdAt: 'desc' }, { id: 'desc' }],
  },
} satisfies Prisma.DebtInclude;

const goalInclude = {
  allocations: {
    orderBy: [{ allocatedOn: 'desc' }, { createdAt: 'desc' }, { id: 'desc' }],
  },
} satisfies Prisma.FinancialGoalInclude;

const categorySelect = {
  id: true,
  code: true,
  label: true,
  direction: true,
  isGamblingRelated: true,
} as const;

@Injectable()
export class FinanceService {
  constructor(private readonly prisma: PrismaService) {}

  async listCategories(
    actor: FinanceActor,
    query: FinanceCategoriesQueryDto,
  ): Promise<FinanceCategoryItemDto[]> {
    return this.withDatabase(async () => {
      const rows = await this.prisma.getClient().transactionCategory.findMany({
        where: {
          active: true,
          OR: [{ userId: null }, { userId: actor.profileId }],
          ...(query.direction ? { direction: query.direction } : {}),
        },
        orderBy: [{ direction: 'asc' }, { code: 'asc' }],
      });
      return rows.map((row) => ({
        id: row.id,
        code: row.code,
        label: row.label,
        direction: row.direction,
        isGamblingRelated: row.isGamblingRelated,
        isSystem: row.userId === null,
      }));
    });
  }

  async listTransactions(
    actor: FinanceActor,
    query: FinanceTransactionsQueryDto,
  ): Promise<FinanceTransactionListEnvelopeDto> {
    const today = localToday(actor.timezone, new Date());
    const range =
      query.from !== undefined || query.to !== undefined
        ? resolveFinanceRange(query.from, query.to, today)
        : null;
    const cursor = query.cursor ? decodeFinanceCursor(query.cursor) : null;
    const limit = query.limit ?? 20;

    return this.withDatabase(async () => {
      const where: Prisma.TransactionWhereInput = {
        userId: actor.profileId,
        ...(!query.includeVoided ? { voidedAt: null } : {}),
        ...(query.direction ? { direction: query.direction } : {}),
        ...(query.categoryId ? { categoryId: query.categoryId } : {}),
        ...(range ? { occurredOn: { gte: range.from, lte: range.to } } : {}),
      };

      if (cursor) {
        where.OR = [
          { occurredOn: { lt: cursor.occurredOn } },
          {
            occurredOn: cursor.occurredOn,
            createdAt: { lt: cursor.createdAt },
          },
          {
            occurredOn: cursor.occurredOn,
            createdAt: cursor.createdAt,
            id: { lt: cursor.id },
          },
        ];
      }

      const rows = await this.prisma.getClient().transaction.findMany({
        where,
        include: { category: { select: categorySelect } },
        orderBy: [
          { occurredOn: 'desc' },
          { createdAt: 'desc' },
          { id: 'desc' },
        ],
        take: limit + 1,
      });

      const hasMore = rows.length > limit;
      const page = hasMore ? rows.slice(0, limit) : rows;
      const last = page[page.length - 1];

      return {
        data: page.map((row) => this.toTransactionDto(row)),
        meta: {
          nextCursor:
            hasMore && last
              ? encodeFinanceCursor(last.occurredOn, last.createdAt, last.id)
              : null,
        },
      };
    });
  }

  async createTransaction(
    actor: FinanceActor,
    input: CreateTransactionDto,
    idempotencyKey: string,
  ): Promise<FinanceTransactionItemDto> {
    const now = new Date();
    const today = localToday(actor.timezone, now);
    const parsed = this.validateCreateInput(input, today);
    const requestHash = financeRequestHash([
      'finance.transaction.create',
      actor.profileId,
      parsed.categoryId,
      parsed.direction,
      parsed.amountIdr.toString(),
      dateLabel(parsed.occurredOn),
      parsed.note ?? null,
    ]);

    return this.withDatabase(() =>
      this.prisma.getClient().$transaction(async (tx) => {
        const replay = await this.findIdempotentReplay(
          tx,
          actor.profileId,
          idempotencyKey,
          'finance.transaction.create',
          requestHash,
          now,
        );
        if (replay) {
          const existing = await tx.transaction.findUnique({
            where: { id: replay.resourceId },
            include: { category: { select: categorySelect } },
          });
          if (!existing || existing.userId !== actor.profileId) {
            throw new ConflictException();
          }
          return this.toTransactionDto(existing);
        }

        await this.assertValidCategory(
          tx,
          actor.profileId,
          parsed.categoryId,
          parsed.direction,
        );

        const transactionId = randomUUID();
        const noteCiphertext =
          parsed.note !== null
            ? encryptFinanceNote(parsed.note, actor.profileId, transactionId)
            : null;

        const created = await tx.transaction.create({
          data: {
            id: transactionId,
            userId: actor.profileId,
            categoryId: parsed.categoryId,
            direction: parsed.direction,
            amountIdr: parsed.amountIdr,
            occurredOn: parsed.occurredOn,
            noteCiphertext,
            sourceType: 'MANUAL',
            sourceId: null,
            replacementOf: null,
          },
          include: { category: { select: categorySelect } },
        });

        await tx.idempotencyKey.create({
          data: {
            userId: actor.profileId,
            operation: 'finance.transaction.create',
            key: idempotencyKey,
            requestHash,
            resourceId: created.id,
            resultStatus: 201,
            expiresAt: new Date(now.getTime() + idempotencyLifetime),
          },
        });

        await tx.auditLog.create({
          data: {
            actorId: actor.profileId,
            action: 'finance.transaction.created',
            entityType: 'transaction',
            entityId: created.id,
            requestId: actor.requestId,
            occurredAt: now,
            metadata: {
              direction: created.direction,
              categoryCode: created.category.code,
              sourceType: created.sourceType,
              hasNote: noteCiphertext !== null,
            },
          },
        });

        return this.toTransactionDto(created);
      }),
    );
  }

  async voidTransaction(
    id: string,
    actor: FinanceActor,
    input: VoidTransactionDto,
    idempotencyKey: string,
  ): Promise<VoidTransactionResultDto> {
    const now = new Date();
    const today = localToday(actor.timezone, now);
    const reason = sanitizeFinanceText(input.reason, 250);
    if (reason.length < 3) {
      throw new UnprocessableEntityException();
    }
    const replacement = input.replacement
      ? this.validateCreateInput(input.replacement, today)
      : null;

    const requestHash = financeRequestHash([
      'finance.transaction.void',
      actor.profileId,
      id,
      reason,
      replacement
        ? [
            replacement.categoryId,
            replacement.direction,
            replacement.amountIdr.toString(),
            dateLabel(replacement.occurredOn),
            replacement.note ?? null,
          ]
        : null,
    ]);

    return this.withDatabase(() =>
      this.prisma.getClient().$transaction(async (tx) => {
        const replay = await this.findIdempotentReplay(
          tx,
          actor.profileId,
          idempotencyKey,
          'finance.transaction.void',
          requestHash,
          now,
        );
        if (replay) {
          const voided = await tx.transaction.findUnique({
            where: { id: replay.resourceId },
            include: { category: { select: categorySelect } },
          });
          if (!voided || voided.userId !== actor.profileId) {
            throw new ConflictException();
          }
          const replacements = await tx.transaction.findMany({
            where: { userId: actor.profileId, replacementOf: voided.id },
            include: { category: { select: categorySelect } },
            take: 1,
          });
          return {
            voided: this.toTransactionDto(voided),
            replacement: replacements[0]
              ? this.toTransactionDto(replacements[0])
              : null,
          };
        }

        const locked = await this.lockTransaction(tx, id);
        if (!locked || locked.user_id !== actor.profileId) {
          throw new NotFoundException();
        }
        if (locked.voided_at !== null) {
          throw new ConflictException();
        }
        if (locked.source_type === 'DEBT') {
          throw new ConflictException();
        }
        if (locked.source_type === 'KARYA' && replacement) {
          throw new UnprocessableEntityException();
        }

        if (replacement) {
          await this.assertValidCategory(
            tx,
            actor.profileId,
            replacement.categoryId,
            replacement.direction,
          );
        }

        const voided = await tx.transaction.update({
          where: { id: locked.id },
          data: {
            voidedAt: now,
            voidReason: reason,
          },
          include: { category: { select: categorySelect } },
        });

        let createdReplacement: TransactionRow | null = null;
        if (replacement) {
          const replacementId = randomUUID();
          const noteCiphertext =
            replacement.note !== null
              ? encryptFinanceNote(
                  replacement.note,
                  actor.profileId,
                  replacementId,
                )
              : null;
          createdReplacement = await tx.transaction.create({
            data: {
              id: replacementId,
              userId: actor.profileId,
              categoryId: replacement.categoryId,
              direction: replacement.direction,
              amountIdr: replacement.amountIdr,
              occurredOn: replacement.occurredOn,
              noteCiphertext,
              sourceType: 'MANUAL',
              sourceId: null,
              replacementOf: voided.id,
            },
            include: { category: { select: categorySelect } },
          });
        }

        await tx.idempotencyKey.create({
          data: {
            userId: actor.profileId,
            operation: 'finance.transaction.void',
            key: idempotencyKey,
            requestHash,
            resourceId: voided.id,
            resultStatus: 201,
            expiresAt: new Date(now.getTime() + idempotencyLifetime),
          },
        });

        await tx.auditLog.create({
          data: {
            actorId: actor.profileId,
            action: 'finance.transaction.voided',
            entityType: 'transaction',
            entityId: voided.id,
            requestId: actor.requestId,
            occurredAt: now,
            metadata: {
              replaced: createdReplacement !== null,
              replacementId: createdReplacement?.id ?? null,
            },
          },
        });

        return {
          voided: this.toTransactionDto(voided),
          replacement: createdReplacement
            ? this.toTransactionDto(createdReplacement)
            : null,
        };
      }),
    );
  }

  async getSummary(
    actor: FinanceActor,
    query: FinanceSummaryQueryDto,
  ): Promise<FinanceSummaryDto> {
    const today = localToday(actor.timezone, new Date());
    const range = resolveFinanceRange(query.from, query.to, today);

    return this.withDatabase(async () => {
      const rows = await this.prisma.getClient().transaction.findMany({
        where: {
          userId: actor.profileId,
          voidedAt: null,
          occurredOn: { gte: range.from, lte: range.to },
        },
        select: {
          direction: true,
          amountIdr: true,
          category: { select: categorySelect },
        },
      });

      const computed = computeFinanceSummary(
        rows.map((row) => ({
          direction: row.direction,
          amountIdr: row.amountIdr,
          categoryId: row.category.id,
          categoryCode: row.category.code,
          categoryLabel: row.category.label,
          isGamblingRelated: row.category.isGamblingRelated,
        })),
      );

      return {
        from: dateLabel(range.from),
        to: dateLabel(range.to),
        totalIncomeIdr: computed.totalIncomeIdr,
        totalExpenseIdr: computed.totalExpenseIdr,
        netCashflowIdr: computed.netCashflowIdr,
        isDeficit: computed.isDeficit,
        gamblingExpenseIdr: computed.gamblingExpenseIdr,
        activeCount: computed.activeCount,
        byCategory: computed.byCategory,
        disclaimer: FINANCE_SUMMARY_DISCLAIMER,
      };
    });
  }

  async listDebts(
    actor: FinanceActor,
    query: FinanceDebtsQueryDto,
  ): Promise<DebtItemDto[]> {
    return this.withDatabase(async () => {
      const rows = await this.prisma.getClient().debt.findMany({
        where: {
          userId: actor.profileId,
          ...(query.status ? { status: query.status } : {}),
        },
        include: debtInclude,
        orderBy: [{ status: 'asc' }, { dueOn: 'asc' }, { id: 'asc' }],
      });
      return rows.map((row) => this.toDebtDto(row));
    });
  }

  async createDebt(
    actor: FinanceActor,
    input: CreateDebtDto,
    idempotencyKey: string,
  ): Promise<DebtItemDto> {
    const now = new Date();
    const creditorAlias = sanitizeFinanceText(input.creditorAlias, 80);
    if (creditorAlias.length < 2) {
      throw new UnprocessableEntityException();
    }
    const initialAmountIdr = parsePositiveIdr(input.initialAmountIdr);
    const feesIdr =
      input.feesIdr !== undefined ? parseNonNegativeIdr(input.feesIdr) : null;
    const dueOn = input.dueOn !== undefined ? civilDate(input.dueOn) : null;
    const interestBps = input.interestBps ?? null;

    const requestHash = financeRequestHash([
      'finance.debt.create',
      actor.profileId,
      creditorAlias,
      initialAmountIdr.toString(),
      interestBps,
      feesIdr?.toString() ?? null,
      dueOn ? dateLabel(dueOn) : null,
    ]);

    return this.withDatabase(() =>
      this.prisma.getClient().$transaction(async (tx) => {
        const replay = await this.findIdempotentReplay(
          tx,
          actor.profileId,
          idempotencyKey,
          'finance.debt.create',
          requestHash,
          now,
        );
        if (replay) {
          const existing = await tx.debt.findUnique({
            where: { id: replay.resourceId },
            include: debtInclude,
          });
          if (!existing || existing.userId !== actor.profileId) {
            throw new ConflictException();
          }
          return this.toDebtDto(existing);
        }

        const debtId = randomUUID();
        const creditorAliasCiphertext = encryptDebtCreditorAlias(
          creditorAlias,
          actor.profileId,
          debtId,
        );
        const created = await tx.debt.create({
          data: {
            id: debtId,
            userId: actor.profileId,
            creditorAliasCiphertext,
            initialAmountIdr,
            outstandingIdr: initialAmountIdr,
            interestBps,
            feesIdr,
            dueOn,
            status: 'ACTIVE',
          },
          include: debtInclude,
        });

        await tx.idempotencyKey.create({
          data: {
            userId: actor.profileId,
            operation: 'finance.debt.create',
            key: idempotencyKey,
            requestHash,
            resourceId: created.id,
            resultStatus: 201,
            expiresAt: new Date(now.getTime() + idempotencyLifetime),
          },
        });

        await tx.auditLog.create({
          data: {
            actorId: actor.profileId,
            action: 'finance.debt.created',
            entityType: 'debt',
            entityId: created.id,
            requestId: actor.requestId,
            occurredAt: now,
            metadata: {
              hasInterest: interestBps !== null && interestBps > 0,
              hasFees: feesIdr !== null && feesIdr > 0n,
              hasDueOn: dueOn !== null,
            },
          },
        });

        return this.toDebtDto(created);
      }),
    );
  }

  async recordDebtPayment(
    debtId: string,
    actor: FinanceActor,
    input: RecordDebtPaymentDto,
    idempotencyKey: string,
  ): Promise<DebtPaymentActionResultDto> {
    const now = new Date();
    const today = localToday(actor.timezone, now);
    const principalIdr = parseNonNegativeIdr(input.principalIdr);
    const interestIdr =
      input.interestIdr !== undefined
        ? parseNonNegativeIdr(input.interestIdr)
        : 0n;
    const feeIdr =
      input.feeIdr !== undefined ? parseNonNegativeIdr(input.feeIdr) : 0n;
    const totalPaidIdr = principalIdr + interestIdr + feeIdr;
    if (totalPaidIdr <= 0n) {
      throw new UnprocessableEntityException();
    }
    const paidOn = civilDate(input.paidOn);
    assertOccurredOnAllowed(paidOn, today);
    const trimmedNote = input.note?.trim();
    const note =
      trimmedNote && trimmedNote.length > 0
        ? sanitizeFinanceText(trimmedNote, 500)
        : null;

    const requestHash = financeRequestHash([
      'finance.debt.payment.create',
      actor.profileId,
      debtId,
      principalIdr.toString(),
      interestIdr.toString(),
      feeIdr.toString(),
      dateLabel(paidOn),
      note,
    ]);

    return this.withDatabase(() =>
      this.prisma.getClient().$transaction(async (tx) => {
        const replay = await this.findIdempotentReplay(
          tx,
          actor.profileId,
          idempotencyKey,
          'finance.debt.payment.create',
          requestHash,
          now,
        );
        if (replay) {
          const payment = await tx.debtPayment.findUnique({
            where: { id: replay.resourceId },
          });
          const debt = await tx.debt.findUnique({
            where: { id: debtId },
            include: debtInclude,
          });
          if (
            !payment ||
            !debt ||
            debt.userId !== actor.profileId ||
            payment.debtId !== debt.id
          ) {
            throw new ConflictException();
          }
          return {
            debt: this.toDebtDto(debt),
            payment: this.toDebtPaymentDto(payment),
          };
        }

        const locked = await this.lockDebt(tx, debtId);
        if (!locked || locked.user_id !== actor.profileId) {
          throw new NotFoundException();
        }
        if (locked.status === 'PAID' || locked.outstanding_idr === 0n) {
          throw new ConflictException();
        }
        if (principalIdr > locked.outstanding_idr) {
          throw new UnprocessableEntityException();
        }

        const debtCategory = await tx.transactionCategory.findFirst({
          where: { userId: null, code: 'DEBT_PAYMENT', active: true },
        });
        if (!debtCategory) {
          throw new ServiceUnavailableException();
        }

        const paymentId = randomUUID();
        const transactionId = randomUUID();
        const noteCiphertext =
          note !== null
            ? encryptFinanceNote(note, actor.profileId, transactionId)
            : null;

        await tx.transaction.create({
          data: {
            id: transactionId,
            userId: actor.profileId,
            categoryId: debtCategory.id,
            direction: 'EXPENSE',
            amountIdr: totalPaidIdr,
            occurredOn: paidOn,
            noteCiphertext,
            sourceType: 'DEBT',
            sourceId: paymentId,
            replacementOf: null,
          },
        });

        const payment = await tx.debtPayment.create({
          data: {
            id: paymentId,
            debtId: locked.id,
            transactionId,
            principalIdr,
            interestIdr,
            feeIdr,
            paidOn,
          },
        });

        const nextOutstanding = locked.outstanding_idr - principalIdr;
        const nextStatus: DebtStatus = nextOutstanding === 0n ? 'PAID' : 'ACTIVE';
        const updatedDebt = await tx.debt.update({
          where: { id: locked.id },
          data: {
            outstandingIdr: nextOutstanding,
            status: nextStatus,
          },
          include: debtInclude,
        });

        await tx.idempotencyKey.create({
          data: {
            userId: actor.profileId,
            operation: 'finance.debt.payment.create',
            key: idempotencyKey,
            requestHash,
            resourceId: payment.id,
            resultStatus: 201,
            expiresAt: new Date(now.getTime() + idempotencyLifetime),
          },
        });

        await tx.auditLog.create({
          data: {
            actorId: actor.profileId,
            action: 'finance.debt.payment.recorded',
            entityType: 'debt_payment',
            entityId: payment.id,
            requestId: actor.requestId,
            occurredAt: now,
            metadata: {
              debtId: locked.id,
              transactionId,
              markedPaid: nextStatus === 'PAID',
            },
          },
        });

        return {
          debt: this.toDebtDto(updatedDebt),
          payment: this.toDebtPaymentDto(payment),
        };
      }),
    );
  }

  async voidDebtPayment(
    debtId: string,
    paymentId: string,
    actor: FinanceActor,
    input: VoidFinanceRecordDto,
    idempotencyKey: string,
  ): Promise<DebtPaymentActionResultDto> {
    const now = new Date();
    const reason = sanitizeFinanceText(input.reason, 250);
    if (reason.length < 3) {
      throw new UnprocessableEntityException();
    }

    const requestHash = financeRequestHash([
      'finance.debt.payment.void',
      actor.profileId,
      debtId,
      paymentId,
      reason,
    ]);

    return this.withDatabase(() =>
      this.prisma.getClient().$transaction(async (tx) => {
        const replay = await this.findIdempotentReplay(
          tx,
          actor.profileId,
          idempotencyKey,
          'finance.debt.payment.void',
          requestHash,
          now,
        );
        if (replay) {
          const payment = await tx.debtPayment.findUnique({
            where: { id: replay.resourceId },
          });
          const debt = await tx.debt.findUnique({
            where: { id: debtId },
            include: debtInclude,
          });
          if (
            !payment ||
            !debt ||
            debt.userId !== actor.profileId ||
            payment.debtId !== debt.id
          ) {
            throw new ConflictException();
          }
          return {
            debt: this.toDebtDto(debt),
            payment: this.toDebtPaymentDto(payment),
          };
        }

        const locked = await this.lockDebt(tx, debtId);
        if (!locked || locked.user_id !== actor.profileId) {
          throw new NotFoundException();
        }
        const existingPayment = await tx.debtPayment.findUnique({
          where: { id: paymentId },
        });
        if (!existingPayment || existingPayment.debtId !== locked.id) {
          throw new NotFoundException();
        }
        if (existingPayment.voidedAt !== null) {
          throw new ConflictException();
        }

        const voidedPayment = await tx.debtPayment.update({
          where: { id: existingPayment.id },
          data: {
            voidedAt: now,
            voidReason: reason,
          },
        });

        await tx.transaction.update({
          where: { id: existingPayment.transactionId },
          data: {
            voidedAt: now,
            voidReason: reason,
          },
        });

        const activePayments = await tx.debtPayment.findMany({
          where: { debtId: locked.id, voidedAt: null },
        });
        const paidPrincipal = activePayments.reduce(
          (sum, row) => sum + row.principalIdr,
          0n,
        );
        const recalculatedOutstanding =
          locked.initial_amount_idr > paidPrincipal
            ? locked.initial_amount_idr - paidPrincipal
            : 0n;
        const nextStatus: DebtStatus =
          recalculatedOutstanding === 0n ? 'PAID' : 'ACTIVE';

        const updatedDebt = await tx.debt.update({
          where: { id: locked.id },
          data: {
            outstandingIdr: recalculatedOutstanding,
            status: nextStatus,
          },
          include: debtInclude,
        });

        await tx.idempotencyKey.create({
          data: {
            userId: actor.profileId,
            operation: 'finance.debt.payment.void',
            key: idempotencyKey,
            requestHash,
            resourceId: voidedPayment.id,
            resultStatus: 201,
            expiresAt: new Date(now.getTime() + idempotencyLifetime),
          },
        });

        await tx.auditLog.create({
          data: {
            actorId: actor.profileId,
            action: 'finance.debt.payment.voided',
            entityType: 'debt_payment',
            entityId: voidedPayment.id,
            requestId: actor.requestId,
            occurredAt: now,
            metadata: {
              debtId: locked.id,
              transactionId: existingPayment.transactionId,
              statusAfter: nextStatus,
            },
          },
        });

        return {
          debt: this.toDebtDto(updatedDebt),
          payment: this.toDebtPaymentDto(voidedPayment),
        };
      }),
    );
  }

  async getDebtProjection(
    debtId: string,
    actor: FinanceActor,
    query: DebtProjectionQueryDto,
  ): Promise<DebtProjectionDto> {
    const hasAllocation = query.monthlyAllocationIdr !== undefined;
    const hasBudgetField =
      query.monthlyIncomeIdr !== undefined ||
      query.essentialsIdr !== undefined ||
      query.reserveIdr !== undefined ||
      query.mandatoryObligationsIdr !== undefined;

    if ((hasAllocation && hasBudgetField) || (!hasAllocation && !hasBudgetField)) {
      throw new BadRequestException();
    }
    if (hasBudgetField && query.monthlyIncomeIdr === undefined) {
      throw new BadRequestException();
    }

    const monthlyAllocationIdr = hasAllocation
      ? parseNonNegativeIdr(query.monthlyAllocationIdr!)
      : undefined;
    const budget = hasBudgetField
      ? {
          monthlyIncomeIdr: parseNonNegativeIdr(query.monthlyIncomeIdr!),
          essentialsIdr: parseNonNegativeIdr(query.essentialsIdr ?? '0'),
          reserveIdr: parseNonNegativeIdr(query.reserveIdr ?? '0'),
          mandatoryObligationsIdr: parseNonNegativeIdr(
            query.mandatoryObligationsIdr ?? '0',
          ),
        }
      : undefined;

    return this.withDatabase(async () => {
      const debt = await this.prisma.getClient().debt.findUnique({
        where: { id: debtId },
      });
      if (!debt || debt.userId !== actor.profileId) {
        throw new NotFoundException();
      }
      const computed = computeDebtProjection({
        outstandingIdr: debt.outstandingIdr,
        interestBps: debt.interestBps,
        feesIdr: debt.feesIdr,
        ...(monthlyAllocationIdr !== undefined ? { monthlyAllocationIdr } : {}),
        ...(budget ? { budget } : {}),
      });
      return {
        debtId: debt.id,
        projectionKind: computed.projectionKind,
        isEstimate: computed.isEstimate,
        isDeficit: computed.isDeficit,
        outstandingIdr: computed.outstandingIdr,
        availableIdr: computed.availableIdr,
        estimatedMonths: computed.estimatedMonths,
        label: computed.label,
        disclaimer: computed.disclaimer,
        supportReferral: computed.supportReferral,
      };
    });
  }

  async listGoals(
    actor: FinanceActor,
    query: FinanceGoalsQueryDto,
  ): Promise<FinancialGoalItemDto[]> {
    return this.withDatabase(async () => {
      const rows = await this.prisma.getClient().financialGoal.findMany({
        where: {
          userId: actor.profileId,
          ...(query.status ? { status: query.status } : {}),
        },
        include: goalInclude,
        orderBy: [{ status: 'asc' }, { createdAt: 'desc' }, { id: 'desc' }],
      });
      return rows.map((row) => this.toGoalDto(row));
    });
  }

  async createGoal(
    actor: FinanceActor,
    input: CreateFinancialGoalDto,
    idempotencyKey: string,
  ): Promise<FinancialGoalItemDto> {
    const now = new Date();
    const name = sanitizeFinanceText(input.name, 80);
    if (name.length < 2) {
      throw new UnprocessableEntityException();
    }
    const targetIdr = parsePositiveIdr(input.targetIdr);
    const requestHash = financeRequestHash([
      'finance.goal.create',
      actor.profileId,
      name,
      targetIdr.toString(),
    ]);

    return this.withDatabase(() =>
      this.prisma.getClient().$transaction(async (tx) => {
        const replay = await this.findIdempotentReplay(
          tx,
          actor.profileId,
          idempotencyKey,
          'finance.goal.create',
          requestHash,
          now,
        );
        if (replay) {
          const existing = await tx.financialGoal.findUnique({
            where: { id: replay.resourceId },
            include: goalInclude,
          });
          if (!existing || existing.userId !== actor.profileId) {
            throw new ConflictException();
          }
          return this.toGoalDto(existing);
        }

        const created = await tx.financialGoal.create({
          data: {
            id: randomUUID(),
            userId: actor.profileId,
            name,
            targetIdr,
            status: 'ACTIVE',
          },
          include: goalInclude,
        });

        await tx.idempotencyKey.create({
          data: {
            userId: actor.profileId,
            operation: 'finance.goal.create',
            key: idempotencyKey,
            requestHash,
            resourceId: created.id,
            resultStatus: 201,
            expiresAt: new Date(now.getTime() + idempotencyLifetime),
          },
        });

        await tx.auditLog.create({
          data: {
            actorId: actor.profileId,
            action: 'finance.goal.created',
            entityType: 'financial_goal',
            entityId: created.id,
            requestId: actor.requestId,
            occurredAt: now,
            metadata: { status: created.status },
          },
        });

        return this.toGoalDto(created);
      }),
    );
  }

  async updateGoal(
    goalId: string,
    actor: FinanceActor,
    input: UpdateFinancialGoalDto,
  ): Promise<FinancialGoalItemDto> {
    const now = new Date();
    if (
      input.name === undefined &&
      input.targetIdr === undefined &&
      input.status === undefined
    ) {
      throw new BadRequestException();
    }
    const name =
      input.name !== undefined ? sanitizeFinanceText(input.name, 80) : undefined;
    if (name !== undefined && name.length < 2) {
      throw new UnprocessableEntityException();
    }
    const targetIdr =
      input.targetIdr !== undefined
        ? parsePositiveIdr(input.targetIdr)
        : undefined;

    return this.withDatabase(() =>
      this.prisma.getClient().$transaction(async (tx) => {
        const locked = await this.lockGoal(tx, goalId);
        if (!locked || locked.user_id !== actor.profileId) {
          throw new NotFoundException();
        }

        const updated = await tx.financialGoal.update({
          where: { id: locked.id },
          data: {
            ...(name !== undefined ? { name } : {}),
            ...(targetIdr !== undefined ? { targetIdr } : {}),
            ...(input.status !== undefined ? { status: input.status } : {}),
          },
          include: goalInclude,
        });

        await tx.auditLog.create({
          data: {
            actorId: actor.profileId,
            action: 'finance.goal.updated',
            entityType: 'financial_goal',
            entityId: updated.id,
            requestId: actor.requestId,
            occurredAt: now,
            metadata: { status: updated.status },
          },
        });

        return this.toGoalDto(updated);
      }),
    );
  }

  async recordGoalAllocation(
    goalId: string,
    actor: FinanceActor,
    input: RecordGoalAllocationDto,
    idempotencyKey: string,
  ): Promise<GoalAllocationActionResultDto> {
    const now = new Date();
    const today = localToday(actor.timezone, now);
    const amountIdr = parsePositiveIdr(input.amountIdr);
    const allocatedOn = civilDate(input.allocatedOn);
    assertOccurredOnAllowed(allocatedOn, today);

    const requestHash = financeRequestHash([
      'finance.goal.allocation.create',
      actor.profileId,
      goalId,
      amountIdr.toString(),
      dateLabel(allocatedOn),
    ]);

    return this.withDatabase(() =>
      this.prisma.getClient().$transaction(async (tx) => {
        const replay = await this.findIdempotentReplay(
          tx,
          actor.profileId,
          idempotencyKey,
          'finance.goal.allocation.create',
          requestHash,
          now,
        );
        if (replay) {
          const allocation = await tx.goalAllocation.findUnique({
            where: { id: replay.resourceId },
          });
          const goal = await tx.financialGoal.findUnique({
            where: { id: goalId },
            include: goalInclude,
          });
          if (!allocation || !goal || goal.userId !== actor.profileId) {
            throw new ConflictException();
          }
          return {
            goal: this.toGoalDto(goal),
            allocation: this.toGoalAllocationDto(allocation),
          };
        }

        const locked = await this.lockGoal(tx, goalId);
        if (!locked || locked.user_id !== actor.profileId) {
          throw new NotFoundException();
        }
        if (locked.status !== 'ACTIVE') {
          throw new ConflictException();
        }

        const allocation = await tx.goalAllocation.create({
          data: {
            id: randomUUID(),
            goalId: locked.id,
            userId: actor.profileId,
            amountIdr,
            allocatedOn,
          },
        });

        const goal = await tx.financialGoal.findUnique({
          where: { id: locked.id },
          include: goalInclude,
        });
        if (!goal) {
          throw new ServiceUnavailableException();
        }

        await tx.idempotencyKey.create({
          data: {
            userId: actor.profileId,
            operation: 'finance.goal.allocation.create',
            key: idempotencyKey,
            requestHash,
            resourceId: allocation.id,
            resultStatus: 201,
            expiresAt: new Date(now.getTime() + idempotencyLifetime),
          },
        });

        await tx.auditLog.create({
          data: {
            actorId: actor.profileId,
            action: 'finance.goal.allocation.recorded',
            entityType: 'goal_allocation',
            entityId: allocation.id,
            requestId: actor.requestId,
            occurredAt: now,
            metadata: { goalId: locked.id },
          },
        });

        return {
          goal: this.toGoalDto(goal),
          allocation: this.toGoalAllocationDto(allocation),
        };
      }),
    );
  }

  async voidGoalAllocation(
    goalId: string,
    allocationId: string,
    actor: FinanceActor,
    input: VoidFinanceRecordDto,
    idempotencyKey: string,
  ): Promise<GoalAllocationActionResultDto> {
    const now = new Date();
    const reason = sanitizeFinanceText(input.reason, 250);
    if (reason.length < 3) {
      throw new UnprocessableEntityException();
    }

    const requestHash = financeRequestHash([
      'finance.goal.allocation.void',
      actor.profileId,
      goalId,
      allocationId,
      reason,
    ]);

    return this.withDatabase(() =>
      this.prisma.getClient().$transaction(async (tx) => {
        const replay = await this.findIdempotentReplay(
          tx,
          actor.profileId,
          idempotencyKey,
          'finance.goal.allocation.void',
          requestHash,
          now,
        );
        if (replay) {
          const allocation = await tx.goalAllocation.findUnique({
            where: { id: replay.resourceId },
          });
          const goal = await tx.financialGoal.findUnique({
            where: { id: goalId },
            include: goalInclude,
          });
          if (!allocation || !goal || goal.userId !== actor.profileId) {
            throw new ConflictException();
          }
          return {
            goal: this.toGoalDto(goal),
            allocation: this.toGoalAllocationDto(allocation),
          };
        }

        const locked = await this.lockGoal(tx, goalId);
        if (!locked || locked.user_id !== actor.profileId) {
          throw new NotFoundException();
        }
        const existing = await tx.goalAllocation.findUnique({
          where: { id: allocationId },
        });
        if (
          !existing ||
          existing.goalId !== locked.id ||
          existing.userId !== actor.profileId
        ) {
          throw new NotFoundException();
        }
        if (existing.voidedAt !== null) {
          throw new ConflictException();
        }

        const voided = await tx.goalAllocation.update({
          where: { id: existing.id },
          data: {
            voidedAt: now,
            voidReason: reason,
          },
        });

        const goal = await tx.financialGoal.findUnique({
          where: { id: locked.id },
          include: goalInclude,
        });
        if (!goal) {
          throw new ServiceUnavailableException();
        }

        await tx.idempotencyKey.create({
          data: {
            userId: actor.profileId,
            operation: 'finance.goal.allocation.void',
            key: idempotencyKey,
            requestHash,
            resourceId: voided.id,
            resultStatus: 201,
            expiresAt: new Date(now.getTime() + idempotencyLifetime),
          },
        });

        await tx.auditLog.create({
          data: {
            actorId: actor.profileId,
            action: 'finance.goal.allocation.voided',
            entityType: 'goal_allocation',
            entityId: voided.id,
            requestId: actor.requestId,
            occurredAt: now,
            metadata: { goalId: locked.id },
          },
        });

        return {
          goal: this.toGoalDto(goal),
          allocation: this.toGoalAllocationDto(voided),
        };
      }),
    );
  }

  async listImportableKaryaPayments(
    actor: FinanceActor,
  ): Promise<FinanceKaryaImportItemDto[]> {
    return this.withDatabase(async () => {
      const client = this.prisma.getClient();
      const payments = await client.jobPayment.findMany({
        where: {
          receiverId: actor.profileId,
          status: 'CONFIRMED',
          assignment: {
            workerId: actor.profileId,
            status: 'PAID',
          },
        },
        select: {
          id: true,
          assignmentId: true,
          amountIdr: true,
          confirmedAt: true,
          assignment: {
            select: {
              titleSnapshot: true,
              demoOnlySnapshot: true,
            },
          },
        },
        orderBy: [{ confirmedAt: 'desc' }, { id: 'desc' }],
        take: 50,
      });

      const paymentIds = payments.map((p) => p.id);
      const imported =
        paymentIds.length > 0
          ? await client.transaction.findMany({
              where: {
                userId: actor.profileId,
                sourceType: 'KARYA',
                sourceId: { in: paymentIds },
                voidedAt: null,
              },
              select: {
                id: true,
                sourceId: true,
              },
            })
          : [];
      const importedByPayment = new Map<string, string>();
      for (const txRow of imported) {
        if (txRow.sourceId) {
          importedByPayment.set(txRow.sourceId, txRow.id);
        }
      }

      return payments
        .filter((p): p is typeof p & { confirmedAt: Date } => p.confirmedAt !== null)
        .map((payment) => {
          const importedTransactionId = importedByPayment.get(payment.id) ?? null;
          return {
            paymentId: payment.id,
            assignmentId: payment.assignmentId,
            titleSnapshot: payment.assignment.titleSnapshot,
            amountIdr: payment.amountIdr.toString(),
            confirmedAt: payment.confirmedAt.toISOString(),
            demoOnlySnapshot: payment.assignment.demoOnlySnapshot,
            canImport:
              !payment.assignment.demoOnlySnapshot &&
              payment.amountIdr > 0n &&
              importedTransactionId === null,
            importedTransactionId,
          };
        });
    });
  }

  async importKaryaPayment(
    paymentId: string,
    actor: FinanceActor,
    input: ImportKaryaPaymentDto,
    idempotencyKey: string,
  ): Promise<ImportKaryaPaymentResultDto> {
    if (input.confirmImport !== true) {
      throw new UnprocessableEntityException();
    }

    const now = new Date();
    const today = localToday(actor.timezone, now);
    const requestedOccurredOn =
      input.occurredOn !== undefined ? civilDate(input.occurredOn) : null;
    if (requestedOccurredOn !== null) {
      assertOccurredOnAllowed(requestedOccurredOn, today);
    }

    const trimmedNote = input.note?.trim();
    const explicitNote =
      trimmedNote && trimmedNote.length > 0
        ? sanitizeFinanceText(trimmedNote, 500)
        : null;

    const requestHash = financeRequestHash([
      'finance.karya.import',
      actor.profileId,
      paymentId,
      input.confirmImport,
      requestedOccurredOn ? dateLabel(requestedOccurredOn) : null,
      explicitNote,
    ]);

    return this.withDatabase(() =>
      this.prisma.getClient().$transaction(async (tx) => {
        const replay = await this.findIdempotentReplay(
          tx,
          actor.profileId,
          idempotencyKey,
          'finance.karya.import',
          requestHash,
          now,
        );
        if (replay) {
          const existing = await tx.transaction.findUnique({
            where: { id: replay.resourceId },
            include: { category: { select: categorySelect } },
          });
          const payment = await tx.jobPayment.findUnique({
            where: { id: paymentId },
            select: { id: true, assignmentId: true, receiverId: true },
          });
          if (
            !existing ||
            existing.userId !== actor.profileId ||
            existing.sourceType !== 'KARYA' ||
            existing.sourceId !== paymentId ||
            !payment ||
            payment.receiverId !== actor.profileId
          ) {
            throw new ConflictException();
          }
          return {
            transaction: this.toTransactionDto(existing),
            paymentId: payment.id,
            assignmentId: payment.assignmentId,
            alreadyImported: true,
          };
        }

        const locked = await this.lockJobPaymentForImport(tx, paymentId);
        if (
          !locked ||
          locked.receiver_id !== actor.profileId ||
          locked.worker_id !== actor.profileId
        ) {
          throw new NotFoundException();
        }
        if (locked.demo_only_snapshot) {
          throw new UnprocessableEntityException();
        }
        if (
          locked.status !== 'CONFIRMED' ||
          locked.assignment_status !== 'PAID' ||
          locked.confirmed_at === null
        ) {
          throw new ConflictException();
        }
        if (locked.amount_idr <= 0n) {
          throw new UnprocessableEntityException();
        }

        const existingActive = await tx.transaction.findFirst({
          where: {
            userId: actor.profileId,
            sourceType: 'KARYA',
            sourceId: locked.id,
            voidedAt: null,
          },
          include: { category: { select: categorySelect } },
        });
        if (existingActive) {
          await tx.idempotencyKey.create({
            data: {
              userId: actor.profileId,
              operation: 'finance.karya.import',
              key: idempotencyKey,
              requestHash,
              resourceId: existingActive.id,
              resultStatus: 201,
              expiresAt: new Date(now.getTime() + idempotencyLifetime),
            },
          });
          return {
            transaction: this.toTransactionDto(existingActive),
            paymentId: locked.id,
            assignmentId: locked.assignment_id,
            alreadyImported: true,
          };
        }

        const karyaCategory = await tx.transactionCategory.findFirst({
          where: {
            userId: null,
            code: 'KARYA',
            direction: 'INCOME',
            active: true,
          },
        });
        if (!karyaCategory) {
          throw new ServiceUnavailableException();
        }

        const confirmedLocalDate = localToday(
          actor.timezone,
          locked.confirmed_at,
        );
        const effectiveOccurredOn =
          requestedOccurredOn ??
          (confirmedLocalDate.getTime() > today.getTime()
            ? today
            : confirmedLocalDate);
        assertOccurredOnAllowed(effectiveOccurredOn, today);

        const transactionId = randomUUID();
        const effectiveNote =
          explicitNote ?? buildDefaultKaryaImportNote(locked.title_snapshot);
        const noteCiphertext = encryptFinanceNote(
          effectiveNote,
          actor.profileId,
          transactionId,
        );

        const created = await tx.transaction.create({
          data: {
            id: transactionId,
            userId: actor.profileId,
            categoryId: karyaCategory.id,
            direction: 'INCOME',
            amountIdr: locked.amount_idr,
            occurredOn: effectiveOccurredOn,
            noteCiphertext,
            sourceType: 'KARYA',
            sourceId: locked.id,
            replacementOf: null,
          },
          include: { category: { select: categorySelect } },
        });

        await tx.idempotencyKey.create({
          data: {
            userId: actor.profileId,
            operation: 'finance.karya.import',
            key: idempotencyKey,
            requestHash,
            resourceId: created.id,
            resultStatus: 201,
            expiresAt: new Date(now.getTime() + idempotencyLifetime),
          },
        });

        await tx.auditLog.create({
          data: {
            actorId: actor.profileId,
            action: 'finance.karya.imported',
            entityType: 'transaction',
            entityId: created.id,
            requestId: actor.requestId,
            occurredAt: now,
            metadata: {
              paymentId: locked.id,
              assignmentId: locked.assignment_id,
              sourceType: 'KARYA',
              confirmImport: true,
            },
          },
        });

        return {
          transaction: this.toTransactionDto(created),
          paymentId: locked.id,
          assignmentId: locked.assignment_id,
          alreadyImported: false,
        };
      }),
    );
  }

  private validateCreateInput(input: CreateTransactionDto, today: Date) {
    const amountIdr = parsePositiveIdr(input.amountIdr);
    const occurredOn = civilDate(input.occurredOn);
    assertOccurredOnAllowed(occurredOn, today);
    const trimmedNote = input.note?.trim();
    const note =
      trimmedNote && trimmedNote.length > 0
        ? sanitizeFinanceText(trimmedNote, 500)
        : null;
    return {
      categoryId: input.categoryId,
      direction: input.direction,
      amountIdr,
      occurredOn,
      note,
    };
  }

  private async assertValidCategory(
    tx: Prisma.TransactionClient,
    userId: string,
    categoryId: string,
    direction: TransactionDirection,
  ): Promise<void> {
    const category = await tx.transactionCategory.findUnique({
      where: { id: categoryId },
    });
    if (
      !category ||
      !category.active ||
      (category.userId !== null && category.userId !== userId) ||
      category.direction !== direction
    ) {
      throw new UnprocessableEntityException();
    }
  }

  private async lockTransaction(
    tx: Prisma.TransactionClient,
    transactionId: string,
  ): Promise<LockedTransactionRow | null> {
    const rows = await tx.$queryRaw<LockedTransactionRow[]>`
      SELECT
        t.id,
        t.user_id,
        t.direction,
        t.source_type,
        t.voided_at
      FROM pulih_private.transactions t
      WHERE t.id = ${transactionId}::uuid
      FOR UPDATE OF t
    `;
    return rows[0] ?? null;
  }

  private async lockDebt(
    tx: Prisma.TransactionClient,
    debtId: string,
  ): Promise<LockedDebtRow | null> {
    const rows = await tx.$queryRaw<LockedDebtRow[]>`
      SELECT
        d.id,
        d.user_id,
        d.initial_amount_idr,
        d.outstanding_idr,
        d.status
      FROM pulih_private.debts d
      WHERE d.id = ${debtId}::uuid
      FOR UPDATE OF d
    `;
    return rows[0] ?? null;
  }

  private async lockGoal(
    tx: Prisma.TransactionClient,
    goalId: string,
  ): Promise<LockedGoalRow | null> {
    const rows = await tx.$queryRaw<LockedGoalRow[]>`
      SELECT
        g.id,
        g.user_id,
        g.status
      FROM pulih_private.financial_goals g
      WHERE g.id = ${goalId}::uuid
      FOR UPDATE OF g
    `;
    return rows[0] ?? null;
  }

  private async lockJobPaymentForImport(
    tx: Prisma.TransactionClient,
    paymentId: string,
  ): Promise<LockedJobPaymentImportRow | null> {
    const rows = await tx.$queryRaw<LockedJobPaymentImportRow[]>`
      SELECT
        jp.id,
        jp.assignment_id,
        jp.amount_idr,
        jp.status,
        jp.confirmed_at,
        jp.receiver_id,
        ja.worker_id,
        ja.status AS assignment_status,
        ja.title_snapshot,
        ja.demo_only_snapshot
      FROM pulih_private.job_payments jp
      JOIN pulih_private.job_assignments ja ON ja.id = jp.assignment_id
      WHERE jp.id = ${paymentId}::uuid
      FOR UPDATE OF jp
    `;
    return rows[0] ?? null;
  }

  private toDebtPaymentDto(row: DebtPaymentRow): DebtPaymentItemDto {
    const totalPaid = row.principalIdr + row.interestIdr + row.feeIdr;
    return {
      id: row.id,
      debtId: row.debtId,
      transactionId: row.transactionId,
      principalIdr: row.principalIdr.toString(),
      interestIdr: row.interestIdr.toString(),
      feeIdr: row.feeIdr.toString(),
      totalPaidIdr: totalPaid.toString(),
      paidOn: dateLabel(row.paidOn),
      voidedAt: row.voidedAt ? row.voidedAt.toISOString() : null,
      voidReason: row.voidReason,
      createdAt: row.createdAt.toISOString(),
    };
  }

  private toDebtDto(row: DebtRow): DebtItemDto {
    return {
      id: row.id,
      creditorAlias: decryptDebtCreditorAlias(
        row.creditorAliasCiphertext,
        row.userId,
        row.id,
      ),
      initialAmountIdr: row.initialAmountIdr.toString(),
      outstandingIdr: row.outstandingIdr.toString(),
      interestBps: row.interestBps,
      feesIdr: row.feesIdr !== null ? row.feesIdr.toString() : null,
      dueOn: row.dueOn ? dateLabel(row.dueOn) : null,
      status: row.status,
      payments: row.payments.map((payment) => this.toDebtPaymentDto(payment)),
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  private toGoalAllocationDto(row: GoalAllocationRow): GoalAllocationItemDto {
    return {
      id: row.id,
      goalId: row.goalId,
      amountIdr: row.amountIdr.toString(),
      allocatedOn: dateLabel(row.allocatedOn),
      voidedAt: row.voidedAt ? row.voidedAt.toISOString() : null,
      voidReason: row.voidReason,
      createdAt: row.createdAt.toISOString(),
    };
  }

  private toGoalDto(row: GoalRow): FinancialGoalItemDto {
    const activeTotal = row.allocations
      .filter((item) => item.voidedAt === null)
      .reduce((sum, item) => sum + item.amountIdr, 0n);
    const progress = computeGoalProgress(activeTotal, row.targetIdr);
    return {
      id: row.id,
      name: row.name,
      targetIdr: row.targetIdr.toString(),
      status: row.status,
      allocatedTotalIdr: progress.allocatedTotalIdr,
      remainingIdr: progress.remainingIdr,
      displayPercent: progress.displayPercent,
      rawPercent: progress.rawPercent,
      isTargetReached: progress.isTargetReached,
      allocations: row.allocations.map((item) =>
        this.toGoalAllocationDto(item),
      ),
      disclaimer: FINANCE_GOAL_DISCLAIMER,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  private toTransactionDto(row: TransactionRow): FinanceTransactionItemDto {
    const note =
      row.noteCiphertext !== null
        ? decryptFinanceNote(row.noteCiphertext, row.userId, row.id)
        : null;
    return {
      id: row.id,
      category: {
        id: row.category.id,
        code: row.category.code,
        label: row.category.label,
        direction: row.category.direction,
        isGamblingRelated: row.category.isGamblingRelated,
      },
      direction: row.direction,
      amountIdr: row.amountIdr.toString(),
      occurredOn: dateLabel(row.occurredOn),
      note,
      sourceType: row.sourceType,
      sourceId: row.sourceId,
      voidedAt: row.voidedAt ? row.voidedAt.toISOString() : null,
      voidReason: row.voidReason,
      replacementOf: row.replacementOf,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  private async buildPaydayOverview(
    reader: Pick<Prisma.TransactionClient, 'paydayPlan'>,
    actor: FinanceActor,
    cycleMonth: string,
    today: Date,
  ): Promise<PaydayOverviewDto> {
    const todayText = dateLabel(today);
    const plan = await reader.paydayPlan.findUnique({
      where: { userId: actor.profileId },
      include: {
        items: {
          orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
          include: {
            completions: {
              where: { cycleMonth },
              select: { completedAt: true },
            },
          },
        },
      },
    });

    if (!plan) {
      return {
        hasPlan: false,
        cycleMonth,
        localToday: todayText,
        paydayDay: null,
        effectivePaydayDate: null,
        isPaydayWindow: false,
        reminderOptIn: false,
        note: null,
        items: [],
        completedCount: 0,
        totalActiveCount: 0,
        completedTargetIdr: '0',
        totalTargetIdr: '0',
        disclaimer: PAYDAY_DISCLAIMER,
        updatedAt: null,
      };
    }

    const windowInfo = computePaydayWindow(cycleMonth, plan.paydayDay, today);
    const note =
      plan.noteCiphertext !== null
        ? decryptPaydayNote(plan.noteCiphertext, actor.profileId, plan.id)
        : null;

    const visibleItems: PaydayPlanItemDto[] = [];
    const progressInputs: Array<{
      active: boolean;
      targetIdr: bigint;
      checked: boolean;
    }> = [];

    for (const item of plan.items) {
      const completion = item.completions[0] ?? null;
      const checked = completion !== null;
      if (!item.active && !checked) continue;
      progressInputs.push({
        active: item.active,
        targetIdr: item.targetIdr,
        checked,
      });
      visibleItems.push({
        id: item.id,
        label: item.label,
        targetIdr: item.targetIdr.toString(),
        sortOrder: item.sortOrder,
        active: item.active,
        checked,
        completedAt: completion ? completion.completedAt.toISOString() : null,
      });
    }

    const progress = computePaydayProgress(progressInputs);
    return {
      hasPlan: true,
      cycleMonth,
      localToday: todayText,
      paydayDay: plan.paydayDay,
      effectivePaydayDate: windowInfo.effectivePaydayDate,
      isPaydayWindow: windowInfo.isPaydayWindow,
      reminderOptIn: plan.reminderOptIn,
      note,
      items: visibleItems,
      completedCount: progress.completedCount,
      totalActiveCount: progress.totalActiveCount,
      completedTargetIdr: progress.completedTargetIdr,
      totalTargetIdr: progress.totalTargetIdr,
      disclaimer: PAYDAY_DISCLAIMER,
      updatedAt: plan.updatedAt.toISOString(),
    };
  }

  async getPayday(
    actor: FinanceActor,
    query: PaydayQueryDto,
  ): Promise<PaydayOverviewDto> {
    const today = localToday(actor.timezone, new Date());
    const cycleMonth = resolveCycleMonth(query.cycleMonth, today);
    return this.withDatabase(() =>
      this.buildPaydayOverview(
        this.prisma.getClient(),
        actor,
        cycleMonth,
        today,
      ),
    );
  }

  async upsertPaydayPlan(
    actor: FinanceActor,
    input: UpsertPaydayPlanDto,
    key: string,
  ): Promise<PaydayOverviewDto> {
    if (
      !Number.isInteger(input.paydayDay) ||
      input.paydayDay < 1 ||
      input.paydayDay > 31
    ) {
      throw new UnprocessableEntityException();
    }
    if (
      !Array.isArray(input.items) ||
      input.items.length < 1 ||
      input.items.length > MAX_PAYDAY_ITEMS
    ) {
      throw new UnprocessableEntityException();
    }

    const cleanedNote =
      input.note !== undefined && input.note.trim().length > 0
        ? sanitizeFinanceText(input.note, 500)
        : null;

    const seenIds = new Set<string>();
    const normalizedItems = input.items.map((item, index) => {
      if (item.id !== undefined) {
        if (seenIds.has(item.id)) {
          throw new UnprocessableEntityException();
        }
        seenIds.add(item.id);
      }
      const label = sanitizeFinanceText(item.label, 80);
      if (label.length < 2) {
        throw new UnprocessableEntityException();
      }
      const targetIdr = parsePositiveIdr(item.targetIdr);
      return {
        id: item.id,
        label,
        targetIdr,
        sortOrder: index,
      };
    });

    const operation = 'finance_payday_upsert';
    const requestHash = financeRequestHash([
      operation,
      input.paydayDay,
      input.reminderOptIn,
      cleanedNote,
      normalizedItems.map((item) => [
        item.id ?? null,
        item.label,
        item.targetIdr.toString(),
        item.sortOrder,
      ]),
    ]);

    return this.withDatabase(() =>
      this.prisma.getClient().$transaction(async (tx) => {
        const now = new Date();
        const today = localToday(actor.timezone, now);
        const cycleMonth = resolveCycleMonth(undefined, today);

        const replay = await this.findIdempotentReplay(
          tx,
          actor.profileId,
          key,
          operation,
          requestHash,
          now,
        );
        if (replay) {
          return this.buildPaydayOverview(tx, actor, cycleMonth, today);
        }

        const existingPlan = await tx.paydayPlan.findUnique({
          where: { userId: actor.profileId },
          include: { items: { select: { id: true } } },
        });
        const existingItemIds = new Set(
          (existingPlan?.items ?? []).map((row) => row.id),
        );
        for (const item of normalizedItems) {
          if (item.id !== undefined && !existingItemIds.has(item.id)) {
            throw new NotFoundException();
          }
        }

        const planId = existingPlan ? existingPlan.id : randomUUID();
        const noteCiphertext =
          cleanedNote !== null
            ? encryptPaydayNote(cleanedNote, actor.profileId, planId)
            : null;

        if (existingPlan) {
          await tx.paydayPlan.update({
            where: { id: planId },
            data: {
              paydayDay: input.paydayDay,
              reminderOptIn: input.reminderOptIn,
              noteCiphertext,
            },
          });
        } else {
          await tx.paydayPlan.create({
            data: {
              id: planId,
              userId: actor.profileId,
              paydayDay: input.paydayDay,
              reminderOptIn: input.reminderOptIn,
              noteCiphertext,
            },
          });
        }

        const keptIds: string[] = [];
        for (const item of normalizedItems) {
          if (item.id !== undefined) {
            keptIds.push(item.id);
            await tx.paydayPlanItem.update({
              where: { id: item.id },
              data: {
                label: item.label,
                targetIdr: item.targetIdr,
                sortOrder: item.sortOrder,
                active: true,
              },
            });
          } else {
            const newId = randomUUID();
            keptIds.push(newId);
            await tx.paydayPlanItem.create({
              data: {
                id: newId,
                planId,
                label: item.label,
                targetIdr: item.targetIdr,
                sortOrder: item.sortOrder,
                active: true,
              },
            });
          }
        }

        if (existingPlan) {
          await tx.paydayPlanItem.updateMany({
            where: {
              planId,
              active: true,
              id: { notIn: keptIds },
            },
            data: { active: false },
          });
        }

        await tx.idempotencyKey.create({
          data: {
            userId: actor.profileId,
            key,
            operation,
            requestHash,
            resourceId: planId,
            resultStatus: 200,
            expiresAt: new Date(now.getTime() + idempotencyLifetime),
          },
        });

        await tx.auditLog.create({
          data: {
            actorId: actor.profileId,
            action: 'FINANCE_PAYDAY_PLAN_SAVED',
            entityType: 'payday_plan',
            entityId: planId,
            requestId: actor.requestId,
            metadata: {
              paydayDay: input.paydayDay,
              activeItemCount: normalizedItems.length,
              reminderOptIn: input.reminderOptIn,
            },
            occurredAt: now,
          },
        });

        return this.buildPaydayOverview(tx, actor, cycleMonth, today);
      }),
    );
  }

  async togglePaydayItem(
    rawCycleMonth: string,
    itemId: string,
    actor: FinanceActor,
    input: TogglePaydayItemDto,
    key: string,
  ): Promise<PaydayOverviewDto> {
    const now = new Date();
    const today = localToday(actor.timezone, now);
    const cycleMonth = resolveCycleMonth(rawCycleMonth, today);

    const operation = 'finance_payday_toggle';
    const requestHash = financeRequestHash([
      operation,
      cycleMonth,
      itemId,
      input.checked,
    ]);

    return this.withDatabase(() =>
      this.prisma.getClient().$transaction(async (tx) => {
        const replay = await this.findIdempotentReplay(
          tx,
          actor.profileId,
          key,
          operation,
          requestHash,
          now,
        );
        if (replay) {
          return this.buildPaydayOverview(tx, actor, cycleMonth, today);
        }

        const item = await tx.paydayPlanItem.findUnique({
          where: { id: itemId },
          include: { plan: { select: { id: true, userId: true } } },
        });
        if (!item || item.plan.userId !== actor.profileId) {
          throw new NotFoundException();
        }

        if (input.checked) {
          if (!item.active) {
            throw new ConflictException();
          }
          const existing = await tx.paydayCheckCompletion.findUnique({
            where: {
              itemId_cycleMonth: { itemId, cycleMonth },
            },
            select: { id: true },
          });
          if (!existing) {
            await tx.paydayCheckCompletion.create({
              data: {
                id: randomUUID(),
                userId: actor.profileId,
                itemId,
                cycleMonth,
                completedAt: now,
              },
            });
          }
        } else {
          await tx.paydayCheckCompletion.deleteMany({
            where: {
              itemId,
              userId: actor.profileId,
              cycleMonth,
            },
          });
        }

        await tx.idempotencyKey.create({
          data: {
            userId: actor.profileId,
            key,
            operation,
            requestHash,
            resourceId: itemId,
            resultStatus: 200,
            expiresAt: new Date(now.getTime() + idempotencyLifetime),
          },
        });

        return this.buildPaydayOverview(tx, actor, cycleMonth, today);
      }),
    );
  }

  private async findIdempotentReplay(
    tx: Prisma.TransactionClient,
    userId: string,
    key: string,
    operation: string,
    requestHash: string,
    now: Date,
  ): Promise<{ resourceId: string } | null> {
    await tx.idempotencyKey.deleteMany({
      where: { userId, key, operation, expiresAt: { lte: now } },
    });
    const existing = await tx.idempotencyKey.findUnique({
      where: { userId_operation_key: { userId, operation, key } },
    });
    if (!existing) return null;
    if (existing.requestHash !== requestHash) {
      throw new ConflictException();
    }
    return { resourceId: existing.resourceId };
  }

  private async withDatabase<T>(action: () => Promise<T>): Promise<T> {
    try {
      return await action();
    } catch (error) {
      if (error instanceof HttpException) throw error;
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        (error as { code?: string }).code === 'P2002'
      ) {
        throw new ConflictException();
      }
      throw new ServiceUnavailableException();
    }
  }
}
