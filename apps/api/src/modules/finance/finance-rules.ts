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
const nonNegativeIdrPattern = /^(?:0|[1-9]\d{0,11})$/;
const invisibleChars = /[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF\u00AD]/g;
const rawHtmlPattern = /[<>]/;
const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const FINANCE_SUMMARY_DISCLAIMER =
  'Ringkasan ini adalah catatan arus kas pribadi dari transaksi yang kamu masukkan, bukan saldo rekening bank atau dompet digital.';

export const FINANCE_GOAL_DISCLAIMER =
  'Alokasi tujuan adalah catatan rencana pribadi yang terpisah dari pengeluaran, bukan saldo rekening bank atau tabungan otomatis.';

export const DEBT_DEFICIT_SUPPORT_REFERRAL =
  'Sisa anggaran bulanan belum mencukupi untuk alokasi cicilan. Jangan menutup kekurangan dengan pinjaman baru atau judi. Pertimbangkan berkonsultasi ke layanan literasi keuangan resmi OJK (sikapiuangmu.ojk.go.id) atau dukungan konseling resmi di halaman Bantuan.';

export function parsePositiveIdr(raw: string): bigint {
  const trimmed = raw.trim();
  if (!positiveIdrPattern.test(trimmed)) {
    throw new UnprocessableEntityException();
  }
  return BigInt(trimmed);
}

export function parseNonNegativeIdr(raw: string): bigint {
  const trimmed = raw.trim();
  if (!nonNegativeIdrPattern.test(trimmed)) {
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
  if (spanDays < 0 || spanDays >= maxRangeDays) {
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

export function buildDefaultKaryaImportNote(titleSnapshot: string): string {
  const cleaned = titleSnapshot
    .normalize('NFKC')
    .replace(invisibleChars, '')
    .replace(/[<>]/g, '')
    .trim();
  if (cleaned.length === 0) {
    return 'Impor pendapatan Karya';
  }
  const prefix = 'Impor Karya: ';
  const maxTitleLength = 500 - prefix.length;
  return `${prefix}${cleaned.slice(0, maxTitleLength)}`;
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

export type DebtProjectionKind =
  | 'PAID'
  | 'BUDGET_DEFICIT'
  | 'PRINCIPAL_ONLY_NO_INTEREST'
  | 'INTEREST_NOT_PROJECTED';

export interface DebtProjectionInput {
  outstandingIdr: bigint;
  interestBps: number | null;
  feesIdr: bigint | null;
  monthlyAllocationIdr?: bigint;
  budget?: {
    monthlyIncomeIdr: bigint;
    essentialsIdr: bigint;
    reserveIdr: bigint;
    mandatoryObligationsIdr: bigint;
  };
}

export interface DebtProjectionComputed {
  projectionKind: DebtProjectionKind;
  isEstimate: boolean;
  isDeficit: boolean;
  outstandingIdr: string;
  availableIdr: string;
  estimatedMonths: number | null;
  label: string;
  disclaimer: string;
  supportReferral: string | null;
}

export function computeDebtProjection(
  input: DebtProjectionInput,
): DebtProjectionComputed {
  const available = input.budget
    ? input.budget.monthlyIncomeIdr -
      input.budget.essentialsIdr -
      input.budget.reserveIdr -
      input.budget.mandatoryObligationsIdr
    : (input.monthlyAllocationIdr ?? 0n);

  if (input.outstandingIdr === 0n) {
    return {
      projectionKind: 'PAID',
      isEstimate: false,
      isDeficit: false,
      outstandingIdr: '0',
      availableIdr: available.toString(),
      estimatedMonths: 0,
      label: 'Utang tercatat sudah lunas',
      disclaimer: 'Sisa pokok tercatat adalah Rp0 berdasarkan pembayaran aktual.',
      supportReferral: null,
    };
  }

  if (available <= 0n) {
    return {
      projectionKind: 'BUDGET_DEFICIT',
      isEstimate: true,
      isDeficit: true,
      outstandingIdr: input.outstandingIdr.toString(),
      availableIdr: available.toString(),
      estimatedMonths: null,
      label: 'Anggaran bulanan belum mencukupi (defisit)',
      disclaimer:
        'Hitungan ini adalah estimasi kemampuan bayar dari angka yang kamu masukkan, bukan saldo rekening bank.',
      supportReferral: DEBT_DEFICIT_SUPPORT_REFERRAL,
    };
  }

  const hasInterestOrFees =
    (input.interestBps !== null && input.interestBps > 0) ||
    (input.feesIdr !== null && input.feesIdr > 0n);
  if (hasInterestOrFees) {
    return {
      projectionKind: 'INTEREST_NOT_PROJECTED',
      isEstimate: true,
      isDeficit: false,
      outstandingIdr: input.outstandingIdr.toString(),
      availableIdr: available.toString(),
      estimatedMonths: null,
      label: 'Utang berbunga atau berbiaya tidak diproyeksikan otomatis',
      disclaimer:
        'Utang yang memiliki bunga atau biaya tambahan tidak diproyeksikan lama pelunasannya tanpa jadwal amortisasi resmi agar tidak menyesatkan.',
      supportReferral: null,
    };
  }

  const months = (input.outstandingIdr + available - 1n) / available;
  return {
    projectionKind: 'PRINCIPAL_ONLY_NO_INTEREST',
    isEstimate: true,
    isDeficit: false,
    outstandingIdr: input.outstandingIdr.toString(),
    availableIdr: available.toString(),
    estimatedMonths: Number(months),
    label: 'Estimasi pelunasan pokok tanpa bunga dan biaya',
    disclaimer:
      'Angka ini adalah estimasi pembagian pokok murni tanpa bunga atau biaya tambahan, terpisah dari catatan pembayaran aktual.',
    supportReferral: null,
  };
}

export interface GoalProgressComputed {
  allocatedTotalIdr: string;
  remainingIdr: string;
  displayPercent: number;
  rawPercent: number;
  isTargetReached: boolean;
}

export function computeGoalProgress(
  allocatedTotalIdr: bigint,
  targetIdr: bigint,
): GoalProgressComputed {
  const remaining = targetIdr > allocatedTotalIdr ? targetIdr - allocatedTotalIdr : 0n;
  const rawPercent = Number((allocatedTotalIdr * 100n) / targetIdr);
  const displayPercent = Math.min(100, rawPercent);
  return {
    allocatedTotalIdr: allocatedTotalIdr.toString(),
    remainingIdr: remaining.toString(),
    displayPercent,
    rawPercent,
    isTargetReached: allocatedTotalIdr >= targetIdr,
  };
}
