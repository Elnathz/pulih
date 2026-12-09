import type { UserSkillSource } from '../../generated/prisma/enums.js';

export const MIN_SKILL_LEVEL = 1;
export const MAX_SKILL_LEVEL = 4;
export const MAX_SELF_DECLARED_SKILL_LEVEL = 2;

export interface JobSkillMatchResult {
  matchedCount: number;
  totalRequired: number;
  eligible: boolean;
}

export function computeJobSkillMatch(
  requirements: ReadonlyArray<{ skillCode: string; minLevel: number }>,
  userSkillLevels: ReadonlyMap<string, number>,
): JobSkillMatchResult {
  const totalRequired = requirements.length;
  if (totalRequired === 0) {
    return { matchedCount: 0, totalRequired: 0, eligible: true };
  }
  let matchedCount = 0;
  for (const requirement of requirements) {
    const level = userSkillLevels.get(requirement.skillCode) ?? 0;
    if (level >= requirement.minLevel) {
      matchedCount += 1;
    }
  }
  return {
    matchedCount,
    totalRequired,
    eligible: matchedCount === totalRequired,
  };
}

export interface ExistingUserSkillState {
  level: number;
  source: UserSkillSource;
  verifiedAt: Date | null;
}

export interface VerifiedWorkSkillResolution {
  level: number;
  source: UserSkillSource;
  verifiedAt: Date;
}

export function resolveVerifiedWorkLevel(
  existing: ExistingUserSkillState | null,
  requiredMinLevel: number,
  now: Date,
): VerifiedWorkSkillResolution {
  const targetLevel = Math.min(
    MAX_SKILL_LEVEL,
    Math.max(MIN_SKILL_LEVEL, requiredMinLevel),
  );
  if (!existing) {
    return {
      level: targetLevel,
      source: 'VERIFIED_WORK',
      verifiedAt: now,
    };
  }
  const nextLevel = Math.min(
    MAX_SKILL_LEVEL,
    Math.max(existing.level, targetLevel),
  );
  const nextSource: UserSkillSource =
    existing.source === 'ADMIN_VERIFIED' ? 'ADMIN_VERIFIED' : 'VERIFIED_WORK';
  const nextVerifiedAt =
    existing.source === 'SELF_DECLARED'
      ? now
      : (existing.verifiedAt ?? now);
  return {
    level: nextLevel,
    source: nextSource,
    verifiedAt: nextVerifiedAt,
  };
}
