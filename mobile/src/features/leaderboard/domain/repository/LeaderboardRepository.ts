import { Result } from '@core/errors/AppError';
import { FocusTag } from '../entities/FocusTag';
import {
  LeaderboardEntry,
  LeaderboardMetric,
} from '../entities/LeaderboardEntry';
import { StandingSnapshot } from '../entities/LeaderboardStanding';
import { LeaderboardStats } from '../entities/LeaderboardStats';

export interface LeaderboardRankingsRepository {
  getTopEntries(
    limitCount: number,
    metric: LeaderboardMetric,
    monthKey: string,
  ): Promise<Result<LeaderboardEntry[]>>;
  getFriendsEntries(
    friendIds: readonly string[],
    metric: LeaderboardMetric,
    monthKey: string,
  ): Promise<Result<LeaderboardEntry[]>>;
}

export interface LeaderboardStandingRepository {
  getMyStanding(
    metric: LeaderboardMetric,
    monthKey: string,
    includeRank: boolean,
  ): Promise<Result<StandingSnapshot>>;
}

export interface LeaderboardRepository {
  publishMyEntry(
    stats: LeaderboardStats,
    handle: string | null,
  ): Promise<Result<void>>;
}

export interface FocusTagRepository {
  getMyFocusTag(): Promise<Result<FocusTag | null>>;
  setFocusTag(tag: FocusTag | null): Promise<Result<void>>;
}
