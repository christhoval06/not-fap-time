import { Result } from '@core/errors/AppError';
import { DailyHabitLog } from '../entities/DailyHabitLog';

export interface DailyHabitRepository {
  logDone(challengeId: string, day: number): Promise<Result<DailyHabitLog>>;
  getHabitPointsForDay(day: number): Promise<Result<number>>;
}
