import {
  collection,
  doc,
  getDocs,
  getFirestore,
  query,
  setDoc,
  where,
} from '@react-native-firebase/firestore';
import { AppError, err, ok, Result } from '@core/errors/AppError';
import { AuthRepository } from '@features/auth/domain/repository/AuthRepository';
import {
  CalendarLog,
  formatDateKey,
} from '@features/calendar/domain/entities/CalendarLog';
import { CalendarRepository } from '@features/calendar/domain/repository/CalendarRepository';
import { CalendarLogModel } from '../models/CalendarLogModel';

export class FirebaseCalendarRepository implements CalendarRepository {
  constructor(private readonly authRepository: AuthRepository) {}

  async getMonthLogs(
    year: number,
    monthIndex: number,
  ): Promise<Result<Record<string, CalendarLog>>> {
    const authResult = await this.authRepository.ensureSignedIn();
    if (!authResult.ok) {
      return authResult;
    }

    try {
      const db = getFirestore();
      const startKey = formatDateKey(year, monthIndex, 1);
      const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
      const endKey = formatDateKey(year, monthIndex, daysInMonth);

      const logsRef = collection(db, 'users', authResult.data, 'calendarLogs');
      const monthQuery = query(
        logsRef,
        where('dateKey', '>=', startKey),
        where('dateKey', '<=', endKey),
      );

      const snapshot = await getDocs(monthQuery);
      const map: Record<string, CalendarLog> = {};

      for (const docSnap of snapshot.docs) {
        const parsed = CalendarLogModel.fromRaw(docSnap.id, docSnap.data());
        if (parsed) {
          map[parsed.dateKey] = parsed;
        }
      }

      return ok(map);
    } catch (error) {
      console.error('[FirebaseCalendarRepository] getMonthLogs:', error);
      return err(
        new AppError('NETWORK_ERROR', 'Could not load calendar logs', error),
      );
    }
  }

  async saveReflection(
    dateKey: string,
    note: string,
  ): Promise<Result<CalendarLog>> {
    const authResult = await this.authRepository.ensureSignedIn();
    if (!authResult.ok) {
      return authResult;
    }

    try {
      const db = getFirestore();
      const logRef = doc(db, 'users', authResult.data, 'calendarLogs', dateKey);
      const updatedAtMs = Date.now();

      await setDoc(logRef, { dateKey, note, updatedAtMs }, { merge: true });

      return ok({
        dateKey,
        status: 'clean',
        note,
        updatedAt: new Date(updatedAtMs),
      });
    } catch (error) {
      console.error('[FirebaseCalendarRepository] saveReflection:', error);
      return err(
        new AppError('NETWORK_ERROR', 'Could not save reflection note', error),
      );
    }
  }
}
