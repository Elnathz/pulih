import type { components } from "@pulih/contracts";

export type FinanceCategory = components["schemas"]["FinanceCategoryItemDto"];
export type FinanceTransaction =
  components["schemas"]["FinanceTransactionItemDto"];
export type FinanceSummary = components["schemas"]["FinanceSummaryDto"];
export type FinanceCategorySummary =
  components["schemas"]["FinanceCategorySummaryDto"];
export type Debt = components["schemas"]["DebtItemDto"];
export type DebtPayment = components["schemas"]["DebtPaymentItemDto"];
export type DebtProjection = components["schemas"]["DebtProjectionDto"];
export type FinancialGoal = components["schemas"]["FinancialGoalItemDto"];
export type GoalAllocation = components["schemas"]["GoalAllocationItemDto"];
export type KaryaImportItem =
  components["schemas"]["FinanceKaryaImportItemDto"];
export type PaydayOverview = components["schemas"]["PaydayOverviewDto"];
export type PaydayPlanItem = components["schemas"]["PaydayPlanItemDto"];
export type UpsertPaydayPlanRequest =
  components["schemas"]["UpsertPaydayPlanDto"];
export type TogglePaydayItemRequest =
  components["schemas"]["TogglePaydayItemDto"];

export type TransactionDirection =
  components["schemas"]["CreateTransactionDto"]["direction"];
export type TransactionSourceType = FinanceTransaction["sourceType"];
export type DebtStatus = Debt["status"];

export const TRANSACTION_PAGE_SIZE = 20;
export const MAX_PAYDAY_ITEMS = 15;
export const PAYDAY_NOTE_MAX_LENGTH = 500;
export const PAYDAY_MANUAL_FALLBACK_NOTICE =
  "Daftar gajian ini adalah checklist perencanaan manual pribadi, bukan transfer otomatis, escrow, atau saldo rekening bank.";

export type FinanceTab = "catatan" | "utang" | "tujuan" | "gajian";

export const FINANCE_TABS: ReadonlyArray<{ id: FinanceTab; label: string }> = [
  { id: "catatan", label: "Catatan" },
  { id: "utang", label: "Utang" },
  { id: "tujuan", label: "Tujuan" },
  { id: "gajian", label: "Gajian" },
];

export const DIRECTION_LABELS: Record<TransactionDirection, string> = {
  INCOME: "Pemasukan",
  EXPENSE: "Pengeluaran",
};

export const SOURCE_TYPE_LABELS: Record<TransactionSourceType, string> = {
  MANUAL: "Manual",
  KARYA: "Karya",
  DEBT: "Pembayaran utang",
};

export const DEBT_STATUS_LABELS: Record<DebtStatus, string> = {
  ACTIVE: "Aktif",
  PAID: "Lunas",
};

const IDR_POSITIVE = /^[1-9]\d{0,11}$/;
const IDR_NON_NEGATIVE = /^(?:0|[1-9]\d{0,11})$/;

const PLAIN_DIGITS = /^\d+$/;
/** Dot-grouped thousands only, so `"1.250.000"` passes and `"2500.50"` does not. */
const GROUPED_DIGITS = /^\d{1,3}(?:\.\d{3})+$/;

/**
 * Canonicalise user input to a digit-only string. Accepts plain digits or
 * dot-grouped thousands (`"1.250.000"`); anything else — decimals, commas,
 * letters — becomes `""` so it can never be silently reshaped into money
 * (AGENTS 7.4: no float money).
 */
export function normalizeIdrInput(value: string): string {
  const compact = value.trim().replace(/\s/g, "");
  if (compact === "") return "";
  if (PLAIN_DIGITS.test(compact) || GROUPED_DIGITS.test(compact)) {
    return compact.replace(/\./g, "").replace(/^0+(?=\d)/, "");
  }
  return "";
}

export function isPositiveIdrInput(value: string): boolean {
  return IDR_POSITIVE.test(normalizeIdrInput(value));
}

export function isNonNegativeIdrInput(value: string): boolean {
  return IDR_NON_NEGATIVE.test(normalizeIdrInput(value));
}

/** Canonical integer string for the API, or `null` when the input is invalid. */
export function toIdrPayload(
  value: string,
  allowZero = false,
): string | null {
  const normalized = normalizeIdrInput(value);
  const valid = allowZero
    ? isNonNegativeIdrInput(normalized)
    : isPositiveIdrInput(normalized);
  return valid ? normalized : null;
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Local (device) calendar date, `YYYY-MM-DD`. */
export function todayIsoDate(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export type FinancePeriod = "BULAN_INI" | "BULAN_LALU";

function monthBounds(monthKey: string): { from: string; to: string } {
  const [yearRaw, monthRaw] = monthKey.split("-").map(Number);
  const year = yearRaw || 2026;
  const monthIndex = (monthRaw || 1) - 1;
  const first = new Date(Date.UTC(year, monthIndex, 1));
  const last = new Date(Date.UTC(year, monthIndex + 1, 0));
  return {
    from: first.toISOString().slice(0, 10),
    to: last.toISOString().slice(0, 10),
  };
}

export function shiftMonthKey(monthKey: string, deltaMonths: number): string {
  const [yearRaw, monthRaw] = monthKey.split("-").map(Number);
  if (!yearRaw || !monthRaw) return monthKey;
  const shifted = new Date(Date.UTC(yearRaw, monthRaw - 1 + deltaMonths, 1));
  return `${shifted.getUTCFullYear()}-${String(shifted.getUTCMonth() + 1).padStart(2, "0")}`;
}

/**
 * Resolve a period to a bounded `[from, to]` range. `to` defaults to today for
 * the current month and to the month's last day for a past month, matching the
 * backend `resolveFinanceRange` default month window (finance-rules.ts).
 */
export function resolveFinancePeriod(
  period: FinancePeriod,
  today: string,
): { from: string; to: string } {
  const monthKey = today.slice(0, 7);
  if (period === "BULAN_LALU") {
    return monthBounds(shiftMonthKey(monthKey, -1));
  }
  return { from: monthBounds(monthKey).from, to: today };
}

export function isValidIsoDate(value: string): boolean {
  return ISO_DATE.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));
}
