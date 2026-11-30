import { FocusTag } from '../../domain/entities/FocusTag';
import {
  LeaderboardEntry,
  LeaderboardMetric,
} from '../../domain/entities/LeaderboardEntry';
import { StandingSnapshot } from '../../domain/entities/LeaderboardStanding';
import { LeaderboardStats } from '../../domain/entities/LeaderboardStats';

export interface LeaderboardDataSource {
  getTop(
    uid: string,
    limitCount: number,
    metric: LeaderboardMetric,
    monthKey: string,
  ): Promise<LeaderboardEntry[]>;
  getFriends(
    uid: string,
    ids: readonly string[],
    metric: LeaderboardMetric,
    monthKey: string,
  ): Promise<LeaderboardEntry[]>;
  getStanding(
    uid: string,
    metric: LeaderboardMetric,
    monthKey: string,
    includeRank: boolean,
  ): Promise<StandingSnapshot>;
  publish(
    uid: string,
    stats: LeaderboardStats,
    handle: string | null,
  ): Promise<void>;
  getFocusTag(uid: string): Promise<FocusTag | null>;
  setFocusTag(uid: string, tag: FocusTag | null): Promise<void>;
}
