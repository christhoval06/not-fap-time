import { DailyHabitLog } from '../../domain/entities/DailyHabitLog';

export interface DailyHabitDataSource {
  logDone(challengeId: string, day: number): Promise<DailyHabitLog>;
  getDayPoints(
    uid: string,
    day: number,
  ): Promise<Record<string, unknown> | undefined>;
}
