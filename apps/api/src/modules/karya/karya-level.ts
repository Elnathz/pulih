const levels = [
  { level: 3, days: 100, limit: 500_000n },
  { level: 2, days: 50, limit: 100_000n },
  { level: 1, days: 3, limit: 50_000n },
] as const;

export function resolveKaryaLevel(checkinDays: number) {
  const current = levels.find(({ days }) => checkinDays >= days);
  const next = levels.find(({ level }) => level === (current?.level ?? 0) + 1);
  return {
    level: current?.level ?? 0,
    checkinDays,
    maximumRewardIdr: current?.limit.toString() ?? null,
    nextLevelDays: next?.days ?? null,
  };
}

export function mayClaimKaryaJob(checkinDays: number, reward: bigint, unpaid: boolean): boolean {
  const current = levels.find(({ days }) => checkinDays >= days);
  return current !== undefined && (unpaid || reward <= current.limit);
}
