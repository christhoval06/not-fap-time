import { LeaderboardEntry } from './LeaderboardEntry';
import { TierProgress } from './Tier';

export type RowBadge = 'hotStreak' | 'defending';

export interface StandingSnapshot {
  entry: LeaderboardEntry | null;
  rank: number | null;
  worldwide: { higher: number; total: number } | null;
  recentDays: number[];
}

export interface MyStanding {
  entry: LeaderboardEntry;
  rank: number | null;
  topPercent: number | null;
  reliability: number;
  tier: TierProgress;
  checkedInToday: boolean;
}

export function getRowBadge(
  days: number,
  lastCheckInDay: number | null | undefined,
  today: number,
): RowBadge | null {
  if (days <= 0) {
    return null;
  }
  return lastCheckInDay != null && lastCheckInDay >= today - 1
    ? 'hotStreak'
    : 'defending';
}

export function getReliability(recentDays: number[], today: number): number {
  const days = new Set(
    recentDays.filter(
      day => Number.isInteger(day) && day >= today - 29 && day <= today,
    ),
  );
  return Math.round((days.size / 30) * 1000) / 10;
}

export function getTopPercent(higher: number, total: number): number | null {
  return total > 0
    ? Math.max(1, Math.ceil(((higher + 1) / total) * 100))
    : null;
}
