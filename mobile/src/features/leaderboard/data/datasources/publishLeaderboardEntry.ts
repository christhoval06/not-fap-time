import {
  doc,
  getFirestore,
  runTransaction,
  serverTimestamp,
} from '@react-native-firebase/firestore';
import { avatarDocument } from '@features/profile/data/datasources/FirestoreAvatarDataSource';
import { PublicAvatarModel } from '@features/profile/data/models/PublicAvatarModel';
import { pointsSummaryDocument } from '@features/challenges/data/datasources/FirestoreChallengesDataSource';
import { PointsSummaryModel } from '@features/challenges/data/models/PointsSummaryModel';
import { LeaderboardStats } from '../../domain/entities/LeaderboardStats';
import { LeaderboardEntryModel } from '../models/LeaderboardEntryModel';
import {
  focusDocument,
  leaderboardDocument,
  statsSummaryDocument,
} from './leaderboardDocuments';

export async function publishLeaderboardEntry(
  uid: string,
  stats: LeaderboardStats,
  handle: string | null,
) {
  const db = getFirestore();
  await runTransaction(db, async transaction => {
    const streak = (
      await transaction.get(doc(db, 'users', uid, 'streaks', 'current'))
    ).data();
    // A member joins the board on the first saved streak.
    if (!streak) {
      return;
    }
    const avatarSnapshot = await transaction.get(avatarDocument(db, uid));
    const pointsSnapshot = await transaction.get(
      pointsSummaryDocument(db, uid),
    );
    const statsSnapshot = await transaction.get(statsSummaryDocument(uid));
    const focusSnapshot = await transaction.get(focusDocument(uid));
    const savedAvatar = PublicAvatarModel.fromRaw(avatarSnapshot.data());
    const avatar = savedAvatar && PublicAvatarModel.toDto(savedAvatar);
    const points = PointsSummaryModel.fromRaw(pointsSnapshot.data());
    const savedStats = {
      currentDays:
        typeof streak.currentDays === 'number'
          ? streak.currentDays
          : stats.currentDays,
      bestDays:
        typeof streak.bestDays === 'number' ? streak.bestDays : stats.bestDays,
    };
    transaction.set(leaderboardDocument(uid), {
      ...LeaderboardEntryModel.toDto(uid, savedStats, handle, points, {
        streak,
        stats: statsSnapshot.data(),
        focus: focusSnapshot.data(),
      }),
      ...(avatar ? { avatar: avatar } : {}),
      updatedAt: serverTimestamp(),
    });
  });
}
