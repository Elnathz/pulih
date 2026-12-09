import { BadRequestException } from '@nestjs/common';
import { dateLabel } from '../recovery/recovery-date.js';

const dayMilliseconds = 86_400_000;
const cycleMonthPattern = /^(\d{4})-(0[1-9]|1[0-2])$/;

export const MAX_PAYDAY_ITEMS = 15;

export const PAYDAY_DISCLAIMER =
  'Daftar gajian ini adalah checklist perencanaan manual pribadi, bukan transfer otomatis, escrow, atau saldo rekening bank.';

export function resolveCycleMonth(
  rawCycleMonth: string | undefined,
  localTodayDate: Date,
): string {
  if (rawCycleMonth === undefined || rawCycleMonth.trim() === '') {
    return dateLabel(localTodayDate).slice(0, 7);
  }
  const trimmed = rawCycleMonth.trim();
  if (!cycleMonthPattern.test(trimmed)) {
    throw new BadRequestException();
  }
  return trimmed;
}

export function resolvePaydayDateInCycle(
  cycleMonth: string,
  paydayDay: number,
): Date {
  const match = cycleMonthPattern.exec(cycleMonth);
  if (!match) {
    throw new BadRequestException();
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const clampedDay = Math.min(Math.max(1, paydayDay), daysInMonth);
  return new Date(Date.UTC(year, month - 1, clampedDay));
}

export interface PaydayWindowComputed {
  effectivePaydayDate: string;
  isPaydayWindow: boolean;
}

export function computePaydayWindow(
  cycleMonth: string,
  paydayDay: number,
  localTodayDate: Date,
): PaydayWindowComputed {
  const effectiveDate = resolvePaydayDateInCycle(cycleMonth, paydayDay);
  const diffDays = Math.round(
    (localTodayDate.getTime() - effectiveDate.getTime()) / dayMilliseconds,
  );
  return {
    effectivePaydayDate: dateLabel(effectiveDate),
    isPaydayWindow: diffDays >= -1 && diffDays <= 2,
  };
}

export interface PaydayProgressItemInput {
  active: boolean;
  targetIdr: bigint;
  checked: boolean;
}

export interface PaydayProgressComputed {
  completedCount: number;
  totalActiveCount: number;
  completedTargetIdr: string;
  totalTargetIdr: string;
}

export function computePaydayProgress(
  items: readonly PaydayProgressItemInput[],
): PaydayProgressComputed {
  let completedCount = 0;
  let totalActiveCount = 0;
  let completedTarget = 0n;
  let totalTarget = 0n;

  for (const item of items) {
    if (!item.active) continue;
    totalActiveCount += 1;
    totalTarget += item.targetIdr;
    if (item.checked) {
      completedCount += 1;
      completedTarget += item.targetIdr;
    }
  }

  return {
    completedCount,
    totalActiveCount,
    completedTargetIdr: completedTarget.toString(),
    totalTargetIdr: totalTarget.toString(),
  };
}
