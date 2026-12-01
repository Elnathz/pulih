import {
  BadRequestException,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';

export const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const dayMilliseconds = 86_400_000;

export function civilDate(value: string): Date {
  const date = new Date(value + 'T00:00:00.000Z');
  if (
    !datePattern.test(value) ||
    value.startsWith('0000') ||
    !Number.isFinite(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  )
    throw new BadRequestException();
  return date;
}

export function dateLabel(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function localToday(timezone: string, now: Date): Date {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      calendar: 'iso8601',
      numberingSystem: 'latn',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(now);
    const fields = Object.fromEntries(
      parts.map(({ type, value }) => [type, value]),
    );
    return civilDate(
      fields.year.padStart(4, '0') + '-' + fields.month + '-' + fields.day,
    );
  } catch {
    throw new ServiceUnavailableException();
  }
}

export function checkEditWindow(date: Date, today: Date): void {
  const age = today.getTime() - date.getTime();
  if (age < 0 || age > 7 * dayMilliseconds)
    throw new UnprocessableEntityException();
}

export function calendarRange(from: string, to: string) {
  const gte = civilDate(from);
  const lte = civilDate(to);
  const span = lte.getTime() - gte.getTime();
  if (span < 0 || span >= 93 * dayMilliseconds) throw new BadRequestException();
  return { gte, lte };
}
