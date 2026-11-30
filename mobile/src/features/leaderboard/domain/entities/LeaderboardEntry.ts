import { PresetAvatar } from '@features/profile/domain/entities/Avatar';

export interface LeaderboardEntry {
  uid: string;
  handle: string;
  currentDays: number;
  bestDays: number;
  rank: number;
  isCurrentUser: boolean;
  avatar: PresetAvatar;
}
