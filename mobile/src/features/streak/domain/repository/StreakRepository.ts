import { Result } from '@core/errors/AppError';
import { Streak } from '../entities/Streak';

export interface StreakRepository {
  getStreak(): Promise<Result<Streak>>;
  saveStreak(streak: Streak, logType: 'clean' | 'reset', dateKey: string): Promise<Result<Streak>>;
}
