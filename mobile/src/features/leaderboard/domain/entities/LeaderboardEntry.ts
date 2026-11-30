import type { Avatar } from '@features/profile/domain/entities/Avatar';
import type { FocusTag } from './FocusTag';

export type LeaderboardScope = 'global' | 'friends' | 'squads';
export type LeaderboardMetric = 'streak' | 'allTime' | 'monthly' | 'points';

export interface LeaderboardSelection {
  scope: LeaderboardScope;
  metric: LeaderboardMetric;
}

export interface LeaderboardEntry {
  uid: string;
  handle: string;
  currentDays: number;
  bestDays: number;
  points: number;
  rank: number;
  isCurrentUser: boolean;
  avatar: Avatar;
  lastCheckInDay?: number | null;
  monthKey?: string;
  monthlyGain?: number;
  focusTag?: FocusTag;
}

export const METRIC_FIELDS = {
  streak: 'currentDays',
  allTime: 'bestDays',
  monthly: 'monthlyGain',
  points: 'points',
} as const satisfies Record<LeaderboardMetric, keyof LeaderboardEntry>;

export function isRankedThisMonth(entry: LeaderboardEntry, monthKey: string) {
  return entry.monthKey === monthKey && entry.monthlyGain !== undefined;
}
