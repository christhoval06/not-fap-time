import { ok, Result } from '@core/errors/AppError';
import { LeaderboardMetric } from '../entities/LeaderboardEntry';
import {
  getReliability,
  getTopPercent,
  MyStanding,
} from '../entities/LeaderboardStanding';
import { getTierProgress } from '../entities/Tier';
import { LeaderboardStandingRepository } from '../repository/LeaderboardRepository';

export class GetMyStandingUseCase {
  constructor(
    private readonly repository: LeaderboardStandingRepository,
    private readonly currentMonthKey: () => string,
    private readonly today: () => number,
  ) {}

  async execute(
    metric: LeaderboardMetric,
    includeRank = true,
  ): Promise<Result<MyStanding | null>> {
    const today = this.today();
    const result = await this.repository.getMyStanding(
      metric,
      this.currentMonthKey(),
      includeRank,
    );
    if (!result.ok) {
      return result;
    }
    const { entry, rank, worldwide, recentDays } = result.data;
    return ok(
      entry && {
        entry,
        rank,
        topPercent:
          worldwide && getTopPercent(worldwide.higher, worldwide.total),
        reliability: getReliability(recentDays, today),
        tier: getTierProgress(entry.currentDays),
        checkedInToday: entry.lastCheckInDay === today,
      },
    );
  }
}
