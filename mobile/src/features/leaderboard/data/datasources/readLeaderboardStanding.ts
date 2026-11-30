import {
  endBefore,
  getCountFromServer,
  getDoc,
  query,
  where,
} from '@react-native-firebase/firestore';
import {
  isRankedThisMonth,
  LeaderboardMetric,
  METRIC_FIELDS,
} from '../../domain/entities/LeaderboardEntry';
import { StandingSnapshot } from '../../domain/entities/LeaderboardStanding';
import { LeaderboardEntryModel } from '../models/LeaderboardEntryModel';
import {
  leaderboardCollection,
  leaderboardDocument,
  orderedLeaderboard,
  statsSummaryDocument,
} from './leaderboardDocuments';

async function readWorldwide(currentDays: number) {
  const board = leaderboardCollection();
  const [higher, total] = await Promise.all([
    getCountFromServer(query(board, where('currentDays', '>', currentDays))),
    getCountFromServer(board),
  ]);
  return { higher: higher.data().count, total: total.data().count };
}

export async function readLeaderboardStanding(
  uid: string,
  metric: LeaderboardMetric,
  monthKey: string,
  includeRank: boolean,
): Promise<StandingSnapshot> {
  const [entryDoc, stats] = await Promise.all([
    getDoc(leaderboardDocument(uid)),
    getDoc(statsSummaryDocument(uid)),
  ]);
  const recent = stats.data()?.recentDays;
  const recentDays = Array.isArray(recent)
    ? recent.filter(Number.isInteger)
    : [];
  if (!entryDoc.exists()) {
    return { entry: null, rank: null, worldwide: null, recentDays };
  }

  const entry = LeaderboardEntryModel.fromRaw(uid, entryDoc.data(), 0, uid);
  const canRank =
    includeRank &&
    typeof entryDoc.data()?.[METRIC_FIELDS[metric]] === 'number' &&
    (metric !== 'monthly' || isRankedThisMonth(entry, monthKey));

  // A snapshot cursor includes the document ID tie-break used by the top query.
  const [ahead, worldwide] = await Promise.all([
    canRank
      ? getCountFromServer(
          query(orderedLeaderboard(metric, monthKey), endBefore(entryDoc)),
        )
      : null,
    metric === 'streak' ? readWorldwide(entry.currentDays) : null,
  ]);
  return {
    entry,
    recentDays,
    rank: ahead && ahead.data().count + 1,
    worldwide,
  };
}
