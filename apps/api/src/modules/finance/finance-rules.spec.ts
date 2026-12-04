import {
  BadRequestException,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import {
  decryptFinanceNote,
  encryptFinanceNote,
} from './finance-crypto.js';
import {
  assertOccurredOnAllowed,
  computeFinanceSummary,
  decodeFinanceCursor,
  encodeFinanceCursor,
  parsePositiveIdr,
  resolveFinanceRange,
} from './finance-rules.js';

const testKey = Buffer.alloc(32, 7).toString('base64');

describe('Finance ledger domain rules and encryption (WBS 4.7 / F05)', () => {
  it('parses strictly positive integer IDR strings without float and rejects zero, negative, or decimal values', () => {
    expect(parsePositiveIdr('1')).toBe(1n);
    expect(parsePositiveIdr('750000')).toBe(750000n);
    expect(parsePositiveIdr('999999999999')).toBe(999999999999n);

    for (const bad of ['0', '-5000', '10000.5', 'Rp50000', '', '1000000000000']) {
      expect(() => parsePositiveIdr(bad)).toThrow(UnprocessableEntityException);
    }
  });

  it('validates date ranges up to 366 days and rejects future occurredOn dates', () => {
    const today = new Date('2026-12-04T00:00:00.000Z');
    expect(resolveFinanceRange(undefined, undefined, today)).toEqual({
      from: new Date('2026-12-01T00:00:00.000Z'),
      to: today,
    });
    expect(
      resolveFinanceRange('2026-01-01', '2026-12-04', today),
    ).toEqual({
      from: new Date('2026-01-01T00:00:00.000Z'),
      to: today,
    });
    expect(resolveFinanceRange(undefined, '2026-11-20', today)).toEqual({
      from: new Date('2026-11-01T00:00:00.000Z'),
      to: new Date('2026-11-20T00:00:00.000Z'),
    });

    expect(() =>
      resolveFinanceRange('2026-12-10', '2026-12-01', today),
    ).toThrow(BadRequestException);
    expect(() =>
      resolveFinanceRange('2025-01-01', '2026-12-04', today),
    ).toThrow(BadRequestException);
    expect(() =>
      resolveFinanceRange('2026-02-30', '2026-03-01', today),
    ).toThrow(BadRequestException);

    expect(() =>
      assertOccurredOnAllowed(new Date('2026-12-04T00:00:00.000Z'), today),
    ).not.toThrow();
    expect(() =>
      assertOccurredOnAllowed(new Date('2026-12-05T00:00:00.000Z'), today),
    ).toThrow(UnprocessableEntityException);
  });

  it('computes exact BigInt summary totals, honest negative deficit, and separate private gambling expense', () => {
    const summary = computeFinanceSummary([
      {
        direction: 'INCOME',
        amountIdr: 1500000n,
        categoryId: 'cat-salary',
        categoryCode: 'SALARY',
        categoryLabel: 'Gaji atau Upah',
        isGamblingRelated: false,
      },
      {
        direction: 'EXPENSE',
        amountIdr: 1200000n,
        categoryId: 'cat-essentials',
        categoryCode: 'ESSENTIALS',
        categoryLabel: 'Kebutuhan Pokok',
        isGamblingRelated: false,
      },
      {
        direction: 'EXPENSE',
        amountIdr: 600000n,
        categoryId: 'cat-gamble',
        categoryCode: 'GAMBLING_LOSS',
        categoryLabel: 'Pengeluaran Perjudian (Privat)',
        isGamblingRelated: true,
      },
    ]);

    expect(summary.totalIncomeIdr).toBe('1500000');
    expect(summary.totalExpenseIdr).toBe('1800000');
    expect(summary.netCashflowIdr).toBe('-300000');
    expect(summary.isDeficit).toBe(true);
    expect(summary.gamblingExpenseIdr).toBe('600000');
    expect(summary.activeCount).toBe(3);
    expect(summary.byCategory).toHaveLength(3);
    expect(summary.byCategory[0]?.categoryCode).toBe('SALARY');
  });

  it('encrypts and decrypts finance notes bound to userId and transactionId and rejects cross-scope decryption', () => {
    const prevKey = process.env.APP_ENCRYPTION_KEY;
    const prevVersion = process.env.KEY_VERSION;
    process.env.APP_ENCRYPTION_KEY = testKey;
    process.env.KEY_VERSION = '1';
    try {
      const cipher = encryptFinanceNote(
        'Belanja kebutuhan dapur minggu pertama',
        'user-1',
        'tx-1',
      );
      expect(cipher).not.toContain('dapur');
      expect(decryptFinanceNote(cipher, 'user-1', 'tx-1')).toBe(
        'Belanja kebutuhan dapur minggu pertama',
      );
      expect(() => decryptFinanceNote(cipher, 'user-2', 'tx-1')).toThrow(
        ServiceUnavailableException,
      );
      expect(() => decryptFinanceNote(cipher, 'user-1', 'tx-2')).toThrow(
        ServiceUnavailableException,
      );
    } finally {
      if (prevKey === undefined) delete process.env.APP_ENCRYPTION_KEY;
      else process.env.APP_ENCRYPTION_KEY = prevKey;
      if (prevVersion === undefined) delete process.env.KEY_VERSION;
      else process.env.KEY_VERSION = prevVersion;
    }
  });

  it('encodes and decodes stable finance cursors and rejects malformed cursors', () => {
    const occurredOn = new Date('2026-12-03T00:00:00.000Z');
    const createdAt = new Date('2026-12-04T03:20:00.000Z');
    const id = '15000000-1500-4000-8000-000000000099';
    const token = encodeFinanceCursor(occurredOn, createdAt, id);
    expect(decodeFinanceCursor(token)).toEqual({ occurredOn, createdAt, id });
    expect(() => decodeFinanceCursor('not-valid-base64-json')).toThrow(
      BadRequestException,
    );
  });
});
