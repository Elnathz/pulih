import {
  BadRequestException,
  UnprocessableEntityException,
} from '@nestjs/common';
import type { TransactionDirection } from '../../generated/prisma/enums.js';
import { civilDate, dateLabel } from '../recovery/recovery-date.js';

const dayMilliseconds = 86_400_000;
const maxRangeDays = 366;
const earliestOccurredOn = new Date('2000-01-01T00:00:00.000Z');
const positiveIdrPattern = /^[1-9]\d{0,11}$/;
const invisibleChars = /[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF\u00AD]/g;
const rawHtmlPattern = /[<>]/;
const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const FINANCE_SUMMARY_DISCLAIMER =
  'Ringkasan ini adalah catatan arus kas pribadi dari transaksi yang kamu masukkan, bukan saldo rekening bank atau dompet digital.';

export function parsePositiveIdr(raw: string): bigint {
  const trimmed = raw.trim();
  if (!positiveIdrPattern.test(trimmed)) {
    throw new UnprocessableEntityException();
  }
  return BigInt(trimmed);
}

export function resolveFinanceRange(
  from: string | undefined,
  to: string | undefined,
  today: Date,
): { from: Date; to: Date } {
  const toDate = to !== undefined ? civilDate(to) : today;
  const defaultFrom = civilDate(`${dateLabel(toDate).slice(0, 7)}-01`);
  const fromDate = from !== undefined ? civilDate(from) : defaultFrom;
  const spanDays = Math.round(
    (toDate.getTime() - fromDate.getTime()) / dayMilliseconds,
  );
  if (spanDays < 0 || spanDays > maxRangeDays) {
    throw new BadRequestException();
  }
  return { from: fromDate, to: toDate };
}

export function assertOccurredOnAllowed(date: Date, today: Date): void {
  if (
    date.getTime() < earliestOccurredOn.getTime() ||
    date.getTime() > today.getTime()
  ) {
    throw new UnprocessableEntityException();
  }
}

export function sanitizeFinanceText(raw: string, maxLength: number): string {
  const cleaned = raw.normalize('NFKC').replace(invisibleChars, '').trim();
  if (
    cleaned.length === 0 ||
    cleaned.length > maxLength ||
    rawHtmlPattern.test(cleaned)
  ) {
    throw new UnprocessableEntityException();
  }
  return cleaned;
}

export interface FinanceSummaryInputRow {
  direction: TransactionDirection;
  amountIdr: bigint;
  categoryId: string;
  categoryCode: string;
  categoryLabel: string;
  isGamblingRelated: boolean;
}

export interface FinanceCategorySummaryOutput {
  categoryId: string;
  categoryCode: string;
  categoryLabel: string;
  direction: TransactionDirection;
  isGamblingRelated: boolean;
  totalIdr: string;
  count: number;
}

export interface FinanceSummaryComputed {
  totalIncomeIdr: string;
  totalExpenseIdr: string;
  netCashflowIdr: string;
  isDeficit: boolean;
  gamblingExpenseIdr: string;
  activeCount: number;
  byCategory: FinanceCategorySummaryOutput[];
}

export function computeFinanceSummary(
  rows: readonly FinanceSummaryInputRow[],
): FinanceSummaryComputed {
  let totalIncome = 0n;
  let totalExpense = 0n;
  let gamblingExpense = 0n;

  const grouped = new Map<
    string,
    {
      categoryId: string;
      categoryCode: string;
      categoryLabel: string;
      direction: TransactionDirection;
      isGamblingRelated: boolean;
      total: bigint;
      count: number;
    }
  >();

  for (const row of rows) {
    if (row.direction === 'INCOME') {
      totalIncome += row.amountIdr;
    } else {
      totalExpense += row.amountIdr;
      if (row.isGamblingRelated) {
        gamblingExpense += row.amountIdr;
      }
    }

    const existing = grouped.get(row.categoryId);
    if (existing) {
      existing.total += row.amountIdr;
      existing.count += 1;
    } else {
      grouped.set(row.categoryId, {
        categoryId: row.categoryId,
        categoryCode: row.categoryCode,
        categoryLabel: row.categoryLabel,
        direction: row.direction,
        isGamblingRelated: row.isGamblingRelated,
        total: row.amountIdr,
        count: 1,
      });
    }
  }

  const net = totalIncome - totalExpense;
  const byCategory: FinanceCategorySummaryOutput[] = [...grouped.values()]
    .sort((a, b) => {
      if (b.total > a.total) return 1;
      if (b.total < a.total) return -1;
      return a.categoryCode.localeCompare(b.categoryCode);
    })
    .map((entry) => ({
      categoryId: entry.categoryId,
      categoryCode: entry.categoryCode,
      categoryLabel: entry.categoryLabel,
      direction: entry.direction,
      isGamblingRelated: entry.isGamblingRelated,
      totalIdr: entry.total.toString(),
      count: entry.count,
    }));

  return {
    totalIncomeIdr: totalIncome.toString(),
    totalExpenseIdr: totalExpense.toString(),
    netCashflowIdr: net.toString(),
    isDeficit: net < 0n,
    gamblingExpenseIdr: gamblingExpense.toString(),
    activeCount: rows.length,
    byCategory,
  };
}

export interface DecodedFinanceCursor {
  occurredOn: Date;
  createdAt: Date;
  id: string;
}

export function encodeFinanceCursor(
  occurredOn: Date,
  createdAt: Date,
  id: string,
): string {
  return Buffer.from(
    JSON.stringify({
      o: dateLabel(occurredOn),
      c: createdAt.toISOString(),
      i: id,
    }),
    'utf8',
  ).toString('base64url');
}

export function decodeFinanceCursor(raw: string): DecodedFinanceCursor {
  try {
    const parsed = JSON.parse(
      Buffer.from(raw, 'base64url').toString('utf8'),
    ) as { o?: unknown; c?: unknown; i?: unknown };
    if (
      typeof parsed.o !== 'string' ||
      typeof parsed.c !== 'string' ||
      typeof parsed.i !== 'string' ||
      !uuidPattern.test(parsed.i)
    ) {
      throw new BadRequestException();
    }
    const occurredOn = civilDate(parsed.o);
    const createdAt = new Date(parsed.c);
    if (!Number.isFinite(createdAt.getTime())) {
      throw new BadRequestException();
    }
    return { occurredOn, createdAt, id: parsed.i };
  } catch (error) {
    if (error instanceof BadRequestException) throw error;
    throw new BadRequestException();
  }
}
