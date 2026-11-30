import { AppError, err, ok, Result } from '@core/errors/AppError';
import { AuthRepository } from '@features/auth/domain/repository/AuthRepository';
import { visibleAvatar } from '@features/profile/domain/entities/Avatar';
import { FocusTag } from '../../domain/entities/FocusTag';
import {
  LeaderboardEntry,
  LeaderboardMetric,
} from '../../domain/entities/LeaderboardEntry';
import { LeaderboardStats } from '../../domain/entities/LeaderboardStats';
import {
  FocusTagRepository,
  LeaderboardRankingsRepository,
  LeaderboardRepository,
  LeaderboardStandingRepository,
} from '../../domain/repository/LeaderboardRepository';
import { LeaderboardDataSource } from '../datasources/LeaderboardDataSource';

export class FirebaseLeaderboardRepository
  implements
    LeaderboardRepository,
    LeaderboardRankingsRepository,
    LeaderboardStandingRepository,
    FocusTagRepository
{
  constructor(
    private readonly auth: AuthRepository,
    private readonly dataSource: LeaderboardDataSource,
    private readonly avatarPhotosEnabled: boolean,
  ) {}

  getTopEntries(
    limitCount: number,
    metric: LeaderboardMetric,
    monthKey: string,
  ) {
    return this.withUid(async uid => {
      const entries = await this.dataSource.getTop(
        uid,
        limitCount,
        metric,
        monthKey,
      );
      return entries.map(this.showAvatar);
    });
  }

  getFriendsEntries(
    friendIds: readonly string[],
    metric: LeaderboardMetric,
    monthKey: string,
  ) {
    return this.withUid(async uid => {
      const entries = await this.dataSource.getFriends(
        uid,
        friendIds,
        metric,
        monthKey,
      );
      return entries.map(this.showAvatar);
    });
  }

  getMyStanding(
    metric: LeaderboardMetric,
    monthKey: string,
    includeRank: boolean,
  ) {
    return this.withUid(async uid => {
      const standing = await this.dataSource.getStanding(
        uid,
        metric,
        monthKey,
        includeRank,
      );
      return {
        ...standing,
        entry: standing.entry && this.showAvatar(standing.entry),
      };
    });
  }

  publishMyEntry(stats: LeaderboardStats, handle: string | null) {
    return this.withUid(uid => this.dataSource.publish(uid, stats, handle));
  }

  getMyFocusTag() {
    return this.withUid(uid => this.dataSource.getFocusTag(uid));
  }

  setFocusTag(tag: FocusTag | null) {
    return this.withUid(uid => this.dataSource.setFocusTag(uid, tag));
  }

  private showAvatar = (entry: LeaderboardEntry): LeaderboardEntry => ({
    ...entry,
    avatar: visibleAvatar(entry.avatar, this.avatarPhotosEnabled),
  });

  private async withUid<T>(
    operation: (uid: string) => Promise<T>,
  ): Promise<Result<T>> {
    const auth = await this.auth.ensureSignedIn();
    if (!auth.ok) {
      return auth;
    }
    try {
      return ok(await operation(auth.data));
    } catch (error) {
      return err(
        new AppError('NETWORK_ERROR', 'Leaderboard operation failed', error),
      );
    }
  }
}
