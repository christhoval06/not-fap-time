import { Result } from '@core/errors/AppError';
import { LeaderboardEntry } from '../entities/LeaderboardEntry';
import { LeaderboardRepository } from '../repository/LeaderboardRepository';

export class GetLeaderboardUseCase {
  constructor(private readonly repository: LeaderboardRepository) {}

  execute(limitCount = 50): Promise<Result<LeaderboardEntry[]>> {
    return this.repository.getTopEntries(limitCount);
  }
}
