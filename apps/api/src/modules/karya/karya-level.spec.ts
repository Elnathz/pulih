import { describe, expect, it } from 'vitest';
import { resolveKaryaLevel, mayClaimKaryaJob } from './karya-level.js';

describe('Karya levels', () => {
  it.each([
    [0, 0, null], [2, 0, null], [3, 1, '50000'], [49, 1, '50000'],
    [50, 2, '100000'], [99, 2, '100000'], [100, 3, '500000'], [730, 3, '500000'],
  ])('reads the level for %i cumulative check-ins', (days, level, maximumRewardIdr) => {
    expect(resolveKaryaLevel(days)).toMatchObject({ level, maximumRewardIdr });
  });

  it('allows amounts at the limit and applies the three-day minimum to every job', () => {
    expect(mayClaimKaryaJob(2, 0n, true)).toBe(false);
    expect(mayClaimKaryaJob(3, 50000n, false)).toBe(true);
    expect(mayClaimKaryaJob(3, 50001n, false)).toBe(false);
    expect(mayClaimKaryaJob(3, 50001n, true)).toBe(true);
  });
});
