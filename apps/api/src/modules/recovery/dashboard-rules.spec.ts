import { describe, expect, it } from 'vitest';
import {
  buildDashboardActions,
  buildTriggerPattern,
  TRIGGER_PATTERN_MIN_REQUIRED,
} from './dashboard-rules.js';

describe('dashboard rules (WBS 2.9)', () => {
  it('returns empty trigger pattern when fewer than 7 check-ins contain triggers', () => {
    const empty = buildTriggerPattern([], 30);
    expect(empty).toEqual({
      sufficientData: false,
      minRequired: TRIGGER_PATTERN_MIN_REQUIRED,
      sampleSize: 0,
      windowDays: 30,
      topTriggers: [],
      source: 'SELF_REPORT_CHECKINS',
      updatedAt: null,
    });

    const sixWithTriggers = [
      { localDate: new Date('2026-12-02T00:00:00.000Z'), triggers: [] as const },
      ...Array.from({ length: 6 }, (_, index) => ({
        localDate: new Date(`2026-11-2${index + 1}T00:00:00.000Z`),
        triggers: ['STRESS'] as const,
      })),
    ];
    const insufficient = buildTriggerPattern(sixWithTriggers, 30);
    expect(insufficient.sufficientData).toBe(false);
    expect(insufficient.sampleSize).toBe(6);
    expect(insufficient.topTriggers).toEqual([]);
    expect(insufficient.updatedAt).toBe('2026-11-26T00:00:00.000Z');
  });

  it('aggregates and sorts trigger counts deterministically once at least 7 trigger check-ins exist', () => {
    const rows = [
      { localDate: new Date('2026-12-01T00:00:00.000Z'), triggers: ['STRESS', 'MONEY_STRESS'] as const },
      { localDate: new Date('2026-11-30T00:00:00.000Z'), triggers: ['STRESS'] as const },
      { localDate: new Date('2026-11-29T00:00:00.000Z'), triggers: ['BOREDOM'] as const },
      { localDate: new Date('2026-11-28T00:00:00.000Z'), triggers: ['MONEY_STRESS'] as const },
      { localDate: new Date('2026-11-27T00:00:00.000Z'), triggers: ['BOREDOM'] as const },
      { localDate: new Date('2026-11-26T00:00:00.000Z'), triggers: ['STRESS'] as const },
      { localDate: new Date('2026-11-25T00:00:00.000Z'), triggers: ['OTHER'] as const },
    ];
    const pattern = buildTriggerPattern(rows, 60);
    expect(pattern).toEqual({
      sufficientData: true,
      minRequired: 7,
      sampleSize: 7,
      windowDays: 60,
      topTriggers: [
        { trigger: 'STRESS', count: 3 },
        { trigger: 'BOREDOM', count: 2 },
        { trigger: 'MONEY_STRESS', count: 2 },
        { trigger: 'OTHER', count: 1 },
      ],
      source: 'SELF_REPORT_CHECKINS',
      updatedAt: '2026-12-01T00:00:00.000Z',
    });
  });

  it('orders deterministic daily actions per FR-10.2 without clinical risk scoring', () => {
    const generatedAt = '2026-12-02T10:00:00.000Z';

    const emptyTodayWithRelapse = buildDashboardActions({
      todayStatus: null,
      recentRelapseDate: '2026-12-01',
      generatedAt,
    });
    expect(emptyTodayWithRelapse.map((action) => action.code)).toEqual([
      'IMMEDIATE_HELP',
      'DAILY_CHECKIN',
      'RELAPSE_REFLECTION',
    ]);
    expect(emptyTodayWithRelapse.every((action) => action.dismissible)).toBe(true);
    expect(emptyTodayWithRelapse.every((action) => action.updatedAt === generatedAt)).toBe(true);
    expect(emptyTodayWithRelapse[2]?.route).toBe('/jeda');
    expect(emptyTodayWithRelapse[2]?.reasonCode).toBe('RECENT_GAMBLING_REPORTED');

    const checkedInCalm = buildDashboardActions({
      todayStatus: 'NO',
      recentRelapseDate: null,
      generatedAt,
    });
    expect(checkedInCalm.map((action) => action.code)).toEqual(['IMMEDIATE_HELP']);
  });
});
