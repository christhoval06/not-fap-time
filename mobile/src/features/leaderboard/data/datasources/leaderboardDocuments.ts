import {
  collection,
  doc,
  documentId,
  getDocs,
  getFirestore,
  orderBy,
  query,
  where,
} from '@react-native-firebase/firestore';
import {
  LeaderboardMetric,
  METRIC_FIELDS,
} from '../../domain/entities/LeaderboardEntry';
import { chunkLeaderboardIds } from '../models/FriendsRankings';

export function leaderboardCollection() {
  return collection(getFirestore(), 'leaderboard');
}

export function orderedLeaderboard(
  metric: LeaderboardMetric,
  monthKey: string,
) {
  const board = leaderboardCollection();
  const order = orderBy(METRIC_FIELDS[metric], 'desc');
  return metric === 'monthly'
    ? query(board, where('monthKey', '==', monthKey), order)
    : query(board, order);
}

export function leaderboardDocument(uid: string) {
  return doc(leaderboardCollection(), uid);
}

export function statsSummaryDocument(uid: string) {
  return doc(getFirestore(), 'users', uid, 'stats', 'summary');
}

export function focusDocument(uid: string) {
  return doc(getFirestore(), 'users', uid, 'profile', 'focus');
}

export async function getPublicEntriesById(
  ids: readonly string[],
  currentUid?: string,
) {
  const chunks = chunkLeaderboardIds(ids, currentUid);
  const snapshots = await Promise.all(
    chunks.map(chunk =>
      getDocs(query(leaderboardCollection(), where(documentId(), 'in', chunk))),
    ),
  );
  return snapshots.flatMap(snapshot => snapshot.docs);
}
