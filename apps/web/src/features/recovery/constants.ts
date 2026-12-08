import type { components } from "@pulih/contracts";

export type RecoverySummary = components["schemas"]["RecoverySummaryDto"];
export type EarnedMilestone = components["schemas"]["EarnedMilestoneDto"];
export type CheckinEntry = components["schemas"]["CheckinEntryDto"];
export type PutCheckinPayload = components["schemas"]["PutCheckinDto"];
export type CheckinSaveResponse = components["schemas"]["CheckinSaveDto"];
export type GamblingStatus = PutCheckinPayload["gamblingStatus"];
export type CheckinTrigger = NonNullable<PutCheckinPayload["triggers"]>[number];

export const EDIT_WINDOW_DAYS = 7;
export const MAX_CALENDAR_SPAN_DAYS = 92; // Inclusive 93 days max on backend
export const HIGH_URGE_THRESHOLD = 8;
export const MILESTONE_THRESHOLDS = [1, 7, 14, 30, 60, 90] as const;

export const GAMBLING_STATUS_OPTIONS: ReadonlyArray<{
  value: GamblingStatus;
  label: string;
  shortLabel: string;
  description: string;
}> = [
  {
    value: "NO",
    label: "Tidak berjudi",
    shortLabel: "Bebas",
    description: "Kamu melewati tanggal ini tanpa transaksi taruhan.",
  },
  {
    value: "YES",
    label: "Sempat berjudi",
    shortLabel: "Kambuh",
    description:
      "Dicatat jujur untuk pemulihan; pencapaianmu tetap aman dan bantuan Jeda selalu terbuka.",
  },
  {
    value: "SKIP",
    label: "Lewati hari ini",
    shortLabel: "Lewati",
    description:
      "Tetap tercatat sebagai check-in harian tanpa menghitung bebas judi.",
  },
] as const;

export const CHECKIN_TRIGGER_OPTIONS: ReadonlyArray<{
  code: CheckinTrigger;
  label: string;
}> = [
  { code: "MONEY_STRESS", label: "Tekanan uang atau utang" },
  { code: "STRESS", label: "Stres atau emosi berat" },
  { code: "BOREDOM", label: "Bosan atau waktu luang" },
  { code: "PEER_INVITATION", label: "Ajakan teman atau lingkungan" },
  { code: "OTHER", label: "Lainnya" },
] as const;

const DAY_MS = 86_400_000;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function parseCivilDate(isoDate: string): Date | null {
  if (!ISO_DATE_RE.test(isoDate)) return null;
  const parsed = new Date(`${isoDate}T00:00:00.000Z`);
  if (!Number.isFinite(parsed.getTime())) return null;
  if (parsed.toISOString().slice(0, 10) !== isoDate) return null;
  return parsed;
}

export function formatCivilDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function shiftIsoDate(isoDate: string, deltaDays: number): string {
  const parsed = parseCivilDate(isoDate);
  if (!parsed) return isoDate;
  return formatCivilDate(new Date(parsed.getTime() + deltaDays * DAY_MS));
}

/**
 * Matches backend `checkEditWindow(date, today)`: only `[today - 7 days, today]`
 * inclusive is editable (`recovery-date.ts`).
 */
export function isWithinEditWindow(
  localDate: string,
  localToday: string,
): boolean {
  const target = parseCivilDate(localDate);
  const today = parseCivilDate(localToday);
  if (!target || !today) return false;
  const diffDays = (today.getTime() - target.getTime()) / DAY_MS;
  return diffDays >= 0 && diffDays <= EDIT_WINDOW_DAYS;
}

export function isFutureCivilDate(
  localDate: string,
  localToday: string,
): boolean {
  const target = parseCivilDate(localDate);
  const today = parseCivilDate(localToday);
  if (!target || !today) return false;
  return target.getTime() > today.getTime();
}

export function getMonthKey(isoDate: string): string {
  return isoDate.slice(0, 7);
}

export function shiftMonthKey(monthKey: string, deltaMonths: number): string {
  const [yRaw, mRaw] = monthKey.split("-").map(Number);
  if (!yRaw || !mRaw) return monthKey;
  const shifted = new Date(Date.UTC(yRaw, mRaw - 1 + deltaMonths, 1));
  return `${shifted.getUTCFullYear()}-${String(shifted.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function getMonthBounds(monthKey: string): {
  from: string;
  to: string;
  label: string;
  days: string[];
  leadingEmptyCount: number;
} {
  const [yRaw, mRaw] = monthKey.split("-").map(Number);
  const year = yRaw || 2026;
  const monthIndex = (mRaw || 1) - 1;
  const firstDay = new Date(Date.UTC(year, monthIndex, 1));
  const lastDay = new Date(Date.UTC(year, monthIndex + 1, 0));

  // Monday-first grid: Monday (1) -> 0 leading, Sunday (0) -> 6 leading
  const utcDay = firstDay.getUTCDay();
  const leadingEmptyCount = (utcDay + 6) % 7;

  const daysInMonth = lastDay.getUTCDate();
  const days: string[] = [];
  for (let day = 1; day <= daysInMonth; day += 1) {
    days.push(
      `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
    );
  }

  let label = monthKey;
  try {
    label = new Intl.DateTimeFormat("id-ID", {
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    }).format(firstDay);
  } catch {
    label = monthKey;
  }

  return {
    from: days[0] ?? `${monthKey}-01`,
    to: days[days.length - 1] ?? `${monthKey}-28`,
    label,
    days,
    leadingEmptyCount,
  };
}

export function getStatusLabel(status: GamblingStatus): string {
  return (
    GAMBLING_STATUS_OPTIONS.find((item) => item.value === status)?.label ??
    status
  );
}

export function getTriggerLabel(code: CheckinTrigger): string {
  return (
    CHECKIN_TRIGGER_OPTIONS.find((item) => item.code === code)?.label ?? code
  );
}
