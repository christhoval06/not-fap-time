import { PresetAvatar } from '@features/profile/domain/entities/Avatar';

export type LeaderboardMetric = 'streak' | 'points';

export interface LeaderboardEntry {
  uid: string;
  handle: string;
  currentDays: number;
  bestDays: number;
  points: number;
  rank: number;
  isCurrentUser: boolean;
  avatar: PresetAvatar;
}
