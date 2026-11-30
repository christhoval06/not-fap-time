import { getDocs, limit, query } from '@react-native-firebase/firestore';
import { LeaderboardMetric } from '../../domain/entities/LeaderboardEntry';
import { rankFriendsEntries } from '../models/FriendsRankings';
import { LeaderboardEntryModel } from '../models/LeaderboardEntryModel';
import { LeaderboardDataSource } from './LeaderboardDataSource';
import {
  getPublicEntriesById,
  orderedLeaderboard,
} from './leaderboardDocuments';
import { publishLeaderboardEntry } from './publishLeaderboardEntry';
import { readLeaderboardStanding } from './readLeaderboardStanding';
import { readFocusTag, writeFocusTag } from './focusTagDocuments';

export class FirestoreLeaderboardDataSource implements LeaderboardDataSource {
  publish = publishLeaderboardEntry;
  getStanding = readLeaderboardStanding;
  getFocusTag = readFocusTag;
  setFocusTag = writeFocusTag;

  async getTop(
    uid: string,
    limitCount: number,
    metric: LeaderboardMetric,
    monthKey: string,
  ) {
    const top = query(orderedLeaderboard(metric, monthKey), limit(limitCount));
    const snapshot = await getDocs(top);
    return snapshot.docs.map((entry, index) =>
      LeaderboardEntryModel.fromRaw(entry.id, entry.data(), index + 1, uid),
    );
  }

  async getFriends(
    uid: string,
    ids: readonly string[],
    metric: LeaderboardMetric,
    monthKey: string,
  ) {
    const docs = await getPublicEntriesById(ids, uid);
    const entries = docs.map(entry =>
      LeaderboardEntryModel.fromRaw(entry.id, entry.data(), 0, uid),
    );
    return rankFriendsEntries(entries, metric, monthKey);
  }
}
