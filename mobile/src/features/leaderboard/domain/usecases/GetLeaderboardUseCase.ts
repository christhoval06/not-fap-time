import { ok, Result } from '@core/errors/AppError';
import {
  LeaderboardEntry,
  LeaderboardSelection,
} from '../entities/LeaderboardEntry';
import { LeaderboardRankingsRepository } from '../repository/LeaderboardRepository';

interface FriendIdProvider {
  execute(): Promise<Result<string[]>>;
}

export class GetLeaderboardUseCase {
  constructor(
    private readonly repository: LeaderboardRankingsRepository,
    private readonly friendIds: FriendIdProvider,
    private readonly currentMonthKey: () => string,
  ) {}

  async execute(
    { scope, metric }: LeaderboardSelection,
    knownFriendIds?: readonly string[],
  ): Promise<Result<LeaderboardEntry[]>> {
    if (scope === 'squads') {
      return ok([]);
    }

    const monthKey = this.currentMonthKey();
    if (scope === 'global') {
      return this.repository.getTopEntries(50, metric, monthKey);
    }

    const friends =
      knownFriendIds === undefined
        ? await this.friendIds.execute()
        : ok(knownFriendIds);
    return friends.ok
      ? this.repository.getFriendsEntries(friends.data, metric, monthKey)
      : friends;
  }
}
