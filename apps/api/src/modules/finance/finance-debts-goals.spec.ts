import {
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import {
  decryptDebtCreditorAlias,
  encryptDebtCreditorAlias,
} from './finance-crypto.js';
import {
  computeDebtProjection,
  computeGoalProgress,
  parseNonNegativeIdr,
} from './finance-rules.js';

const testKey = Buffer.alloc(32, 11).toString('base64');

describe('Finance debt planner, projection, and goal rules (WBS 4.8 / F05)', () => {
  it('parses non-negative integer IDR strings without float and rejects negative or decimal values', () => {
    expect(parseNonNegativeIdr('0')).toBe(0n);
    expect(parseNonNegativeIdr('750000')).toBe(750000n);
    expect(parseNonNegativeIdr('999999999999')).toBe(999999999999n);

    for (const bad of ['-1', '100.5', 'Rp0', '', '1000000000000']) {
      expect(() => parseNonNegativeIdr(bad)).toThrow(
        UnprocessableEntityException,
      );
    }
  });

  it('encrypts and decrypts creditor alias bound to userId and debtId', () => {
    const prevKey = process.env.APP_ENCRYPTION_KEY;
    const prevVersion = process.env.KEY_VERSION;
    process.env.APP_ENCRYPTION_KEY = testKey;
    process.env.KEY_VERSION = '1';
    try {
      const cipher = encryptDebtCreditorAlias(
        'Pinjaman Koperasi Kantor',
        'user-1',
        'debt-1',
      );
      expect(cipher).not.toContain('Koperasi');
      expect(decryptDebtCreditorAlias(cipher, 'user-1', 'debt-1')).toBe(
        'Pinjaman Koperasi Kantor',
      );
      expect(() =>
        decryptDebtCreditorAlias(cipher, 'user-2', 'debt-1'),
      ).toThrow(ServiceUnavailableException);
      expect(() =>
        decryptDebtCreditorAlias(cipher, 'user-1', 'debt-2'),
      ).toThrow(ServiceUnavailableException);
    } finally {
      if (prevKey === undefined) delete process.env.APP_ENCRYPTION_KEY;
      else process.env.APP_ENCRYPTION_KEY = prevKey;
      if (prevVersion === undefined) delete process.env.KEY_VERSION;
      else process.env.KEY_VERSION = prevVersion;
    }
  });

  it('computes exact BigInt principal-only payoff months (Rp6jt / Rp750rb = 8), handles interest honestly, and surfaces budget deficit with support referral', () => {
    // PRD AC-05: Rp6,000,000 / Rp750,000 = 8 months without interest
    const exact = computeDebtProjection({
      outstandingIdr: 6_000_000n,
      interestBps: null,
      feesIdr: null,
      monthlyAllocationIdr: 750_000n,
    });
    expect(exact.projectionKind).toBe('PRINCIPAL_ONLY_NO_INTEREST');
    expect(exact.isEstimate).toBe(true);
    expect(exact.isDeficit).toBe(false);
    expect(exact.estimatedMonths).toBe(8);
    expect(exact.availableIdr).toBe('750000');

    // Ceiling rounding when remainder > 0
    const ceilCase = computeDebtProjection({
      outstandingIdr: 6_000_001n,
      interestBps: 0,
      feesIdr: 0n,
      monthlyAllocationIdr: 750_000n,
    });
    expect(ceilCase.estimatedMonths).toBe(9);

    // Interest-bearing debt does NOT invent fake compound projection
    const withInterest = computeDebtProjection({
      outstandingIdr: 6_000_000n,
      interestBps: 1200,
      feesIdr: null,
      monthlyAllocationIdr: 750_000n,
    });
    expect(withInterest.projectionKind).toBe('INTEREST_NOT_PROJECTED');
    expect(withInterest.estimatedMonths).toBeNull();
    expect(withInterest.isEstimate).toBe(true);

    // Budget deficit displays negative available cash honestly with support referral
    const deficit = computeDebtProjection({
      outstandingIdr: 6_000_000n,
      interestBps: null,
      feesIdr: null,
      budget: {
        monthlyIncomeIdr: 3_000_000n,
        essentialsIdr: 2_500_000n,
        reserveIdr: 500_000n,
        mandatoryObligationsIdr: 500_000n,
      },
    });
    expect(deficit.projectionKind).toBe('BUDGET_DEFICIT');
    expect(deficit.isDeficit).toBe(true);
    expect(deficit.availableIdr).toBe('-500000');
    expect(deficit.estimatedMonths).toBeNull();
    expect(deficit.supportReferral).not.toBeNull();

    // Already paid debt
    const paid = computeDebtProjection({
      outstandingIdr: 0n,
      interestBps: 1200,
      feesIdr: 50_000n,
      monthlyAllocationIdr: 750_000n,
    });
    expect(paid.projectionKind).toBe('PAID');
    expect(paid.estimatedMonths).toBe(0);
  });

  it('computes goal progress allowing allocations above target while capping displayPercent at 100', () => {
    expect(computeGoalProgress(1_350_000n, 3_000_000n)).toEqual({
      allocatedTotalIdr: '1350000',
      remainingIdr: '1650000',
      displayPercent: 45,
      rawPercent: 45,
      isTargetReached: false,
    });

    expect(computeGoalProgress(3_600_000n, 3_000_000n)).toEqual({
      allocatedTotalIdr: '3600000',
      remainingIdr: '0',
      displayPercent: 100,
      rawPercent: 120,
      isTargetReached: true,
    });
  });
});
