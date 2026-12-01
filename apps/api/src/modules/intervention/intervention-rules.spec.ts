import {
  buildCrisisReferral,
  evaluateDistressState,
  evaluateKaryaEligibility,
  interventionDisclaimer,
  validateChosenActions,
} from './intervention-rules.js';

describe('Jeda deterministic rules', () => {
  it('flags high distress when urge level reaches threshold and emphasizes crisis referral', () => {
    expect(evaluateDistressState({ urgeLevel: 7, threshold: 8 })).toBe(false);
    expect(evaluateDistressState({ urgeLevel: 8, threshold: 8 })).toBe(true);
    expect(evaluateDistressState({ beforeLevel: 9, afterLevel: 3, threshold: 8 })).toBe(false);
    expect(evaluateDistressState({ beforeLevel: 4, afterLevel: 8, threshold: 8 })).toBe(true);
    expect(evaluateDistressState({ beforeLevel: 9, afterLevel: null, threshold: 8 })).toBe(true);

    const normal = buildCrisisReferral(false);
    const urgent = buildCrisisReferral(true);
    expect(normal.helpRoute).toBe('/bantuan');
    expect(normal.emphasized).toBe(false);
    expect(urgent.emphasized).toBe(true);
    expect(interventionDisclaimer).toContain('bukan diagnosis');
  });

  it('never offers Karya automatically during high distress or without explicit user readiness', () => {
    expect(
      evaluateKaryaEligibility({ readyForKarya: false, highDistress: false }),
    ).toBe(false);
    expect(
      evaluateKaryaEligibility({ readyForKarya: true, highDistress: true }),
    ).toBe(false);
    expect(
      evaluateKaryaEligibility({ readyForKarya: true, highDistress: false }),
    ).toBe(true);
  });

  it('validates chosen actions against template steps while allowing empty skipped selections', () => {
    const stepIds = new Set(['step-a', 'step-b']);
    expect(validateChosenActions([], stepIds)).toEqual([]);
    expect(validateChosenActions(['step-b', 'step-a', 'step-b'], stepIds)).toEqual([
      'step-b',
      'step-a',
    ]);
    expect(() => validateChosenActions(['unknown-step'], stepIds)).toThrow();
  });
});
