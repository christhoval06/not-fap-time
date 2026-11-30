const TIERS = [
  { tier: 'recruit', days: 0 },
  { tier: 'warrior', days: 7 },
  { tier: 'monk', days: 30 },
  { tier: 'guardian', days: 60 },
  { tier: 'sentinel', days: 90 },
  { tier: 'titan', days: 120 },
  { tier: 'sovereign', days: 180 },
] as const;

export type Tier = (typeof TIERS)[number]['tier'];

export interface TierProgress {
  tier: Tier;
  next: { tier: Tier; days: number; daysLeft: number } | null;
  progress: number;
}

export function getTierProgress(days: number): TierProgress {
  const streak = Number.isFinite(days) ? Math.max(0, days) : 0;
  const index = TIERS.findIndex(({ days: threshold }) => threshold > streak);
  if (index < 0) {
    return { tier: 'sovereign', next: null, progress: 1 };
  }
  const current = TIERS[index - 1];
  const next = TIERS[index];
  return {
    tier: current.tier,
    next: { ...next, daysLeft: next.days - streak },
    progress: (streak - current.days) / (next.days - current.days),
  };
}
