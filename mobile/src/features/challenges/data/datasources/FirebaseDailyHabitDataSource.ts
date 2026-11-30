import { doc, getDoc, getFirestore } from '@react-native-firebase/firestore';
import { getFunctions, httpsCallable } from '@react-native-firebase/functions';
import { DailyHabitLog } from '../../domain/entities/DailyHabitLog';
import { DailyHabitDataSource } from './DailyHabitDataSource';

export class FirebaseDailyHabitDataSource implements DailyHabitDataSource {
  async logDone(challengeId: string, day: number): Promise<DailyHabitLog> {
    const callable = httpsCallable<
      { challengeId: string; day: number },
      DailyHabitLog
    >(getFunctions(), 'logDailyChallengeDone');
    const { data } = await callable({ challengeId, day });
    return data;
  }

  async getDayPoints(uid: string, day: number) {
    const snapshot = await getDoc(
      doc(getFirestore(), 'users', uid, 'dailyPoints', String(day)),
    );
    return snapshot.data();
  }
}
