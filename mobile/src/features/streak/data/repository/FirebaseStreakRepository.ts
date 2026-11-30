import {
  doc,
  getDoc,
  getFirestore,
  setDoc,
} from '@react-native-firebase/firestore';
import { AppError, err, ok, Result } from '@core/errors/AppError';
import { AuthRepository } from '@features/auth/domain/repository/AuthRepository';
import { Streak } from '@features/streak/domain/entities/Streak';
import { StreakRepository } from '@features/streak/domain/repository/StreakRepository';
import { StreakModel } from '../models/StreakModel';

export class FirebaseStreakRepository implements StreakRepository {
  constructor(private readonly authRepository: AuthRepository) {}

  async getStreak(): Promise<Result<Streak>> {
    const authResult = await this.authRepository.ensureSignedIn();
    if (!authResult.ok) {
      return authResult;
    }

    try {
      const db = getFirestore();
      const ref = doc(db, 'users', authResult.data, 'streaks', 'current');
      const snap = await getDoc(ref);
      return ok(StreakModel.fromRaw(snap.data()));
    } catch (error) {
      return err(
        new AppError('NETWORK_ERROR', 'Could not load streak', error),
      );
    }
  }

  async saveStreak(
    streak: Streak,
    logType: 'clean' | 'reset',
    dateKey: string,
  ): Promise<Result<Streak>> {
    const authResult = await this.authRepository.ensureSignedIn();
    if (!authResult.ok) {
      return authResult;
    }

    try {
      const db = getFirestore();
      const uid = authResult.data;

      const streakRef = doc(db, 'users', uid, 'streaks', 'current');
      const logRef = doc(db, 'users', uid, 'calendarLogs', dateKey);
      const statusAtMs = Date.now();

      await Promise.all([
        setDoc(streakRef, StreakModel.toDto(streak), { merge: true }),
        setDoc(
          logRef,
          { dateKey, status: logType, statusAtMs, updatedAtMs: statusAtMs },
          { merge: true },
        ),
      ]);

      return ok(streak);
    } catch (error) {
      console.error('[FirebaseStreakRepository] getStreak:', error);
      return err(
        new AppError('NETWORK_ERROR', 'Could not load streak', error),
      );
    }
  }
}
