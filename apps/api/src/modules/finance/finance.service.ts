import { randomUUID } from 'node:crypto';
import {
  ConflictException,
  HttpException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client.js';
import type {
  TransactionDirection,
  TransactionSourceType,
} from '../../generated/prisma/enums.js';
import { PrismaService } from '../database/prisma.service.js';
import { civilDate, dateLabel, localToday } from '../recovery/recovery-date.js';
import {
  decryptFinanceNote,
  encryptFinanceNote,
  financeRequestHash,
} from './finance-crypto.js';
import {
  assertOccurredOnAllowed,
  computeFinanceSummary,
  decodeFinanceCursor,
  encodeFinanceCursor,
  FINANCE_SUMMARY_DISCLAIMER,
  parsePositiveIdr,
  resolveFinanceRange,
  sanitizeFinanceText,
} from './finance-rules.js';
import type {
  CreateTransactionDto,
  FinanceCategoriesQueryDto,
  FinanceCategoryItemDto,
  FinanceSummaryDto,
  FinanceSummaryQueryDto,
  FinanceTransactionItemDto,
  FinanceTransactionListEnvelopeDto,
  FinanceTransactionsQueryDto,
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
        include: { category: { select: categorySelect } },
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
