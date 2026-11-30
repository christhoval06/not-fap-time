import { container } from '@core/di/container';
import { ok } from '@core/errors/AppError';
import {
  LeaderboardEntry,
  LeaderboardSelection,
} from '../../domain/entities/LeaderboardEntry';
import { MyStanding } from '../../domain/entities/LeaderboardStanding';

export interface Rankings {
  entries: LeaderboardEntry[];
  standing: MyStanding | null;
  friendCount: number | null;
  error: boolean;
  standingError: boolean;
}

export async function loadLeaderboard(
  selection: LeaderboardSelection,
): Promise<Rankings> {
  const { metric, scope } = selection;
  const friendIds = container.friends.getFriendIds.execute();
  const entries =
    scope === 'friends'
      ? friendIds.then(result =>
          result.ok
            ? container.leaderboard.getTopEntries.execute(
                selection,
                result.data,
              )
            : result,
        )
      : container.leaderboard.getTopEntries.execute(selection);

  const [friends, rankings] = await Promise.all([friendIds, entries]);
  const listed = rankings.ok
    ? rankings.data.find(entry => entry.isCurrentUser)
    : undefined;
  const own =
    scope === 'squads'
      ? ok(null)
      : await container.leaderboard.getMyStanding.execute(
          metric,
          scope === 'global' && !listed,
        );
  const standing = own.ok ? own.data : null;

  return {
    entries: rankings.ok ? rankings.data : [],
    standing: standing && { ...standing, rank: listed?.rank ?? standing.rank },
    friendCount: friends.ok ? friends.data.length : null,
    error: !rankings.ok,
    standingError: !own.ok,
  };
}
