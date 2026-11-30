import { Result } from '@core/errors/AppError';
import {
  LeaderboardEntry,
  LeaderboardMetric,
} from '../entities/LeaderboardEntry';
import { LeaderboardStats } from '../entities/LeaderboardStats';

export interface LeaderboardRepository {
  getTopEntries(
    limitCount?: number,
    sortBy?: LeaderboardMetric,
  ): Promise<Result<LeaderboardEntry[]>>;
  /**
   * Writes the signed-in user's own entry. The backend rejects stats that do not
   * match the user's stored streak, and a handle other than their claimed
   * username, so callers must pass saved values. A null handle publishes the
   * anonymous "Vanguard-XXXX" name.
   */
  publishMyEntry(
    stats: LeaderboardStats,
    handle: string | null,
  ): Promise<Result<void>>;
}
