import {
  isRankedThisMonth,
  LeaderboardEntry,
  LeaderboardMetric,
  METRIC_FIELDS,
} from '../../domain/entities/LeaderboardEntry';

const FIRESTORE_IN_LIMIT = 30;

export function chunkLeaderboardIds(
  ids: readonly string[],
  currentUid?: string,
): string[][] {
  const unique = [
    ...new Set(currentUid === undefined ? ids : [currentUid, ...ids]),
  ];
  const chunks: string[][] = [];
  for (let start = 0; start < unique.length; start += FIRESTORE_IN_LIMIT) {
    chunks.push(unique.slice(start, start + FIRESTORE_IN_LIMIT));
  }
  return chunks;
}

export function rankFriendsEntries(
  entries: LeaderboardEntry[],
  metric: LeaderboardMetric,
  monthKey: string,
) {
  const field = METRIC_FIELDS[metric];
  return entries
    .filter(entry => metric !== 'monthly' || isRankedThisMonth(entry, monthKey))
    .sort(
      (a, b) =>
        (b[field] ?? 0) - (a[field] ?? 0) ||
        (a.uid > b.uid ? 1 : a.uid < b.uid ? -1 : 0),
    )
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}
