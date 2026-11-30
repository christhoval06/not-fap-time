import { ok, Result } from '@core/errors/AppError';
import { LeaderboardStats } from '../entities/LeaderboardStats';
import { LeaderboardRepository } from '../repository/LeaderboardRepository';
import { PublicHandleProvider } from '../repository/PublicHandleProvider';
import { StreakStatsProvider } from '../repository/StreakStatsProvider';

/** Publishes the user's saved streak and username to the leaderboard. */
export class SyncMyLeaderboardEntryUseCase {
  constructor(
    private readonly statsProvider: StreakStatsProvider,
    private readonly handleProvider: PublicHandleProvider,
    private readonly repository: LeaderboardRepository,
  ) {}

  async execute(savedStats?: LeaderboardStats): Promise<Result<void>> {
    const [stats, handle] = await Promise.all([
      savedStats === undefined
        ? this.statsProvider.getMyStats()
        : ok(savedStats),
      this.handleProvider.getMyHandle(),
    ]);
    if (!stats.ok) {
      return stats;
    }
    if (!handle.ok) {
      return handle;
    }
    return this.repository.publishMyEntry(stats.data, handle.data);
  }
}
