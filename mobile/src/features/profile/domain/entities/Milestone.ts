export type MilestoneId =
  | 'spark'
  | 'balance'
  | 'severed'
  | 'vanguard'
  | 'rebirth';

export interface MilestoneTier {
  id: MilestoneId;
  days: number;
}

export const MILESTONE_TIERS: readonly MilestoneTier[] = [
  { id: 'spark', days: 7 },
  { id: 'balance', days: 14 },
  { id: 'severed', days: 21 },
  { id: 'vanguard', days: 30 },
  { id: 'rebirth', days: 90 },
];

export interface MilestoneProgress {
  /** Badges unlocked by the best streak ever reached. A slip never takes these away. */
  earned: MilestoneTier[];
  /** The next tier above the current streak, or null when every tier is passed. */
  next: MilestoneTier | null;
  /** 0..1 share of `next.days` already covered by the current streak. */
  progressToNext: number;
  daysToNext: number;
  total: number;
}

export function buildMilestoneProgress(
  currentDays: number,
  bestDays: number,
  tiers: readonly MilestoneTier[] = MILESTONE_TIERS,
): MilestoneProgress {
  const current = Math.max(0, Math.floor(currentDays));
  const best = Math.max(current, Math.floor(bestDays));

  const earned = tiers.filter(tier => best >= tier.days);
  const nextIndex = tiers.findIndex(tier => tier.days > current);
  const next = nextIndex === -1 ? null : tiers[nextIndex];

  if (!next) {
    return {
      earned,
      next: null,
      progressToNext: 1,
      daysToNext: 0,
      total: tiers.length,
    };
  }

  return {
    earned,
    next,
    progressToNext: current / next.days,
    daysToNext: next.days - current,
    total: tiers.length,
  };
}
