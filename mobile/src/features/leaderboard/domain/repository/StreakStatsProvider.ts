import { Result } from '@core/errors/AppError';
import { LeaderboardStats } from '../entities/LeaderboardStats';

/** Narrow view of the streak: only what the leaderboard needs to publish. */
export interface StreakStatsProvider {
  getMyStats(): Promise<Result<LeaderboardStats>>;
}
