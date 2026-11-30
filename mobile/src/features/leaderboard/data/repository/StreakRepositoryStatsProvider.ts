import { ok, Result } from '@core/errors/AppError';
import { LeaderboardStats } from '@features/leaderboard/domain/entities/LeaderboardStats';
import { StreakStatsProvider } from '@features/leaderboard/domain/repository/StreakStatsProvider';
import { StreakRepository } from '@features/streak/domain/repository/StreakRepository';

/** Adapts the streak repository to the narrow view the leaderboard needs. */
export class StreakRepositoryStatsProvider implements StreakStatsProvider {
  constructor(private readonly streakRepository: StreakRepository) {}

  async getMyStats(): Promise<Result<LeaderboardStats>> {
    const result = await this.streakRepository.getStreak();
    if (!result.ok) {
      return result;
    }
    const { currentDays, bestDays } = result.data;
    return ok({ currentDays, bestDays });
  }
}
