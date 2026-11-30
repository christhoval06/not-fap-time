import {
  collection,
  doc,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
} from '@react-native-firebase/firestore';
import { AppError, err, ok, Result } from '@core/errors/AppError';
import { AuthRepository } from '@features/auth/domain/repository/AuthRepository';
import {
  LeaderboardEntry,
  LeaderboardMetric,
} from '@features/leaderboard/domain/entities/LeaderboardEntry';
import { LeaderboardStats } from '@features/leaderboard/domain/entities/LeaderboardStats';
import { LeaderboardRepository } from '@features/leaderboard/domain/repository/LeaderboardRepository';
import { avatarDocument } from '@features/profile/data/datasources/FirestoreAvatarDataSource';
import { PresetAvatarModel } from '@features/profile/data/models/PresetAvatarModel';
import { pointsSummaryDocument } from '@features/challenges/data/datasources/FirestoreChallengesDataSource';
import { PointsSummaryModel } from '@features/challenges/data/models/PointsSummaryModel';
import { LeaderboardEntryModel } from '../models/LeaderboardEntryModel';

export class FirebaseLeaderboardRepository implements LeaderboardRepository {
  constructor(private readonly authRepository: AuthRepository) {}

  async getTopEntries(
    limitCount = 50,
    sortBy: LeaderboardMetric = 'streak',
  ): Promise<Result<LeaderboardEntry[]>> {
    const authResult = await this.authRepository.ensureSignedIn();
    if (!authResult.ok) {
      return authResult;
    }

    try {
      const db = getFirestore();
      const leaderboardRef = collection(db, 'leaderboard');
      const topQuery = query(
        leaderboardRef,
        orderBy(sortBy === 'points' ? 'points' : 'currentDays', 'desc'),
        limit(limitCount),
      );

      const snapshot = await getDocs(topQuery);
      const entries = snapshot.docs.map((docSnap, index) =>
        LeaderboardEntryModel.fromRaw(
          docSnap.id,
          docSnap.data(),
          index + 1,
          authResult.data,
        ),
      );

      return ok(entries);
    } catch (error) {
      console.error('[FirebaseLeaderboardRepository] getTopEntries:', error);
      return err(
        new AppError('NETWORK_ERROR', 'Could not load leaderboard', error),
      );
    }
  }

  async publishMyEntry(
    stats: LeaderboardStats,
    handle: string | null,
  ): Promise<Result<void>> {
    const authResult = await this.authRepository.ensureSignedIn();
    if (!authResult.ok) {
      return authResult;
    }

    try {
      const uid = authResult.data;
      const db = getFirestore();
      const entryRef = doc(db, 'leaderboard', uid);
      const streakRef = doc(db, 'users', uid, 'streaks', 'current');
      await runTransaction(db, async transaction => {
        // Rules only accept an entry that mirrors a saved streak, so a user who
        // has never checked in joins the board on their first check-in instead.
        const streakSnapshot = await transaction.get(streakRef);
        if (!streakSnapshot.exists()) {
          return;
        }
        const snapshot = await transaction.get(avatarDocument(db, uid));
        const avatar = PresetAvatarModel.fromRaw(snapshot.data());
        const pointsSnapshot = await transaction.get(
          pointsSummaryDocument(db, uid),
        );
        const points = PointsSummaryModel.fromRaw(pointsSnapshot.data());
        transaction.set(entryRef, {
          ...LeaderboardEntryModel.toDto(uid, stats, handle, points),
          ...(avatar ? { avatar: PresetAvatarModel.toDto(avatar) } : {}),
          updatedAt: serverTimestamp(),
        });
      });
      return ok(undefined);
    } catch (error) {
      console.error('[FirebaseLeaderboardRepository] publishMyEntry:', error);
      return err(
        new AppError('NETWORK_ERROR', 'Could not update leaderboard', error),
      );
    }
  }
}
