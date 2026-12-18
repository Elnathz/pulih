import {
  BadRequestException,
  ConflictException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../database/prisma.service.js';
import { civilDate } from '../recovery/recovery-date.js';
import { decryptPaydayNote, encryptPaydayNote } from './finance-crypto.js';
import { FinanceService } from './finance.service.js';
import {
  computePaydayProgress,
  computePaydayWindow,
  PAYDAY_DISCLAIMER,
  resolveCycleMonth,
  resolvePaydayDateInCycle,
} from './payday-rules.js';

const userId = '11111111-1111-4111-8111-111111111111';
const otherUserId = '99999999-9999-4999-8999-999999999999';
const planId = '22222222-2222-4222-8222-222222222222';
const itemId1 = '33333333-3333-4333-8333-333333333333';
const itemId2 = '44444444-4444-4444-8444-444444444444';
const requestId = '55555555-5555-4555-8555-555555555555';
const idemKey = '66666666-6666-4666-8666-666666666666';
const actor = { profileId: userId, timezone: 'Asia/Jakarta', requestId };

beforeAll(() => {
  process.env.APP_ENCRYPTION_KEY = Buffer.alloc(32, 7).toString('base64');
  process.env.KEY_VERSION = '1';
});

describe('payday-rules', () => {
  it('resolves default cycleMonth from localToday and rejects invalid cycle formats', () => {
    expect(resolveCycleMonth(undefined, civilDate('2026-12-09'))).toBe('2026-12');
    expect(resolveCycleMonth('2026-02', civilDate('2026-12-09'))).toBe('2026-02');
    expect(() => resolveCycleMonth('2026-13', civilDate('2026-12-09'))).toThrow(
      BadRequestException,
    );
    expect(() => resolveCycleMonth('26-12', civilDate('2026-12-09'))).toThrow(
      BadRequestException,
    );
  });

  it('clamps paydayDay to last calendar day in short months and leap years', () => {
    expect(resolvePaydayDateInCycle('2026-02', 31).toISOString().slice(0, 10)).toBe(
      '2026-02-28',
    );
    expect(resolvePaydayDateInCycle('2028-02', 31).toISOString().slice(0, 10)).toBe(
      '2028-02-29',
    );
    expect(resolvePaydayDateInCycle('2026-04', 31).toISOString().slice(0, 10)).toBe(
      '2026-04-30',
    );
  });

  it('computes H-1 through H+2 payday window including month boundaries', () => {
    expect(
      computePaydayWindow('2026-12', 25, civilDate('2026-12-23')).isPaydayWindow,
    ).toBe(false);
    expect(
      computePaydayWindow('2026-12', 25, civilDate('2026-12-24')).isPaydayWindow,
    ).toBe(true);
    expect(
      computePaydayWindow('2026-12', 25, civilDate('2026-12-27')).isPaydayWindow,
    ).toBe(true);
    expect(
      computePaydayWindow('2026-12', 25, civilDate('2026-12-28')).isPaydayWindow,
    ).toBe(false);

    // Month boundary: paydayDay=1 viewed on Dec 31 for Jan cycle is H-1.
    expect(
      computePaydayWindow('2027-01', 1, civilDate('2026-12-31')).isPaydayWindow,
    ).toBe(true);
    // Viewing an older cycle is never in the active window.
    expect(
      computePaydayWindow('2026-11', 25, civilDate('2026-12-25')).isPaydayWindow,
    ).toBe(false);
  });

  it('computes exact BigInt progress over active items while ignoring deactivated items in denominators', () => {
    const progress = computePaydayProgress([
      { active: true, targetIdr: 1_500_000n, checked: true },
      { active: true, targetIdr: 500_000n, checked: false },
      { active: false, targetIdr: 250_000n, checked: true },
    ]);
    expect(progress).toEqual({
      completedCount: 1,
      totalActiveCount: 2,
      completedTargetIdr: '1500000',
      totalTargetIdr: '2000000',
    });
  });

  it('encrypts and decrypts payday notes scoped to userId and planId', () => {
    const cipher = encryptPaydayNote('Sisihkan dulu sebelum belanja', userId, planId);
    expect(cipher).not.toContain('Sisihkan');
    expect(decryptPaydayNote(cipher, userId, planId)).toBe(
      'Sisihkan dulu sebelum belanja',
    );
    expect(() => decryptPaydayNote(cipher, otherUserId, planId)).toThrow();
  });
});

describe('FinanceService Payday Checklist (D-036)', () => {
  it('returns an honest empty overview with manual disclaimer when user has no plan yet', async () => {
    const client = {
      paydayPlan: { findUnique: vi.fn().mockResolvedValue(null) },
    };
    const service = new FinanceService(
      { getClient: () => client } as unknown as PrismaService,
    );
    const overview = await service.getPayday(actor, { cycleMonth: '2026-12' });
    expect(overview.hasPlan).toBe(false);
    expect(overview.items).toEqual([]);
    expect(overview.totalTargetIdr).toBe('0');
    expect(overview.disclaimer).toBe(PAYDAY_DISCLAIMER);
  });

  it('rejects duplicate item IDs in PUT /finance/payday with 422', async () => {
    const service = new FinanceService(
      { getClient: () => ({}) } as unknown as PrismaService,
    );
    await expect(
      service.upsertPaydayPlan(
        actor,
        {
          paydayDay: 25,
          reminderOptIn: true,
          items: [
            { id: itemId1, label: 'Kebutuhan pokok', targetIdr: '1500000' },
            { id: itemId1, label: 'Cicilan utang', targetIdr: '500000' },
          ],
        },
        idemKey,
      ),
    ).rejects.toBeInstanceOf(UnprocessableEntityException);
  });

  it('rejects toggling a foreign user payday item with 404 (IDOR protection)', async () => {
    const tx = {
      idempotencyKey: {
        deleteMany: vi.fn().mockResolvedValue({ count: 0 }),
        findUnique: vi.fn().mockResolvedValue(null),
      },
      paydayPlanItem: {
        findUnique: vi.fn().mockResolvedValue({
          id: itemId1,
          planId,
          active: true,
          plan: { id: planId, userId: otherUserId },
        }),
      },
    };
    const service = new FinanceService(
      {
        getClient: () => ({
          $transaction: (fn: (arg: typeof tx) => unknown) => fn(tx),
        }),
      } as unknown as PrismaService,
    );
    await expect(
      service.togglePaydayItem('2026-12', itemId1, actor, { checked: true }, idemKey),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rejects checking a deactivated payday item with 409', async () => {
    const tx = {
      idempotencyKey: {
        deleteMany: vi.fn().mockResolvedValue({ count: 0 }),
        findUnique: vi.fn().mockResolvedValue(null),
      },
      paydayPlanItem: {
        findUnique: vi.fn().mockResolvedValue({
          id: itemId2,
          planId,
          active: false,
          plan: { id: planId, userId },
        }),
      },
    };
    const service = new FinanceService(
      {
        getClient: () => ({
          $transaction: (fn: (arg: typeof tx) => unknown) => fn(tx),
        }),
      } as unknown as PrismaService,
    );
    await expect(
      service.togglePaydayItem('2026-12', itemId2, actor, { checked: true }, idemKey),
    ).rejects.toBeInstanceOf(ConflictException);
  });
});
