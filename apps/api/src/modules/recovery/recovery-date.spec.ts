import {
  BadRequestException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import {
  calendarRange,
  checkEditWindow,
  civilDate,
  dateLabel,
  localToday,
} from './recovery-date.js';

describe('Nyala local dates', () => {
  it('parses exact calendar dates without normalizing impossible dates', () => {
    expect(dateLabel(civilDate('2024-02-29'))).toBe('2024-02-29');
    for (const date of [
      '2026-02-29',
      '2026-02-30',
      '2026-2-01',
      '0000-01-01',
    ]) {
      expect(() => civilDate(date)).toThrow(BadRequestException);
    }
  });

  it('derives the local day and checks the edit window in calendar days', () => {
    const now = new Date('2026-12-01T17:30:00Z');
    const today = localToday('Asia/Jakarta', now);
    expect(dateLabel(today)).toBe('2026-12-02');
    expect(dateLabel(localToday('America/New_York', now))).toBe('2026-12-01');
    expect(() => checkEditWindow(civilDate('2026-11-25'), today)).not.toThrow();
    expect(() => checkEditWindow(civilDate('2026-11-24'), today)).toThrow(
      UnprocessableEntityException,
    );
    expect(() => checkEditWindow(civilDate('2026-12-03'), today)).toThrow(
      UnprocessableEntityException,
    );
    expect(() => calendarRange('2026-01-01', '2026-04-03')).not.toThrow();
    expect(() => calendarRange('2026-01-01', '2026-04-04')).toThrow(
      BadRequestException,
    );
  });
});
