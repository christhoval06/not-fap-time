import { Result } from '@core/errors/AppError';
import { getTodayDateKey, Streak } from '../entities/Streak';
import { StreakRepository } from '../repository/StreakRepository';

export class ResetStreakUseCase {
  constructor(private readonly repository: StreakRepository) {}

  async execute(today: Date = new Date()): Promise<Result<Streak>> {
    const currentResult = await this.repository.getStreak();
    if (!currentResult.ok) {
      return currentResult;
    }

    const todayKey = getTodayDateKey(today);
    const updated: Streak = {
      currentDays: 0,
      bestDays: currentResult.data.bestDays,
      lastCheckInDate: null,
      updatedAt: today,
    };

    return this.repository.saveStreak(updated, 'reset', todayKey);
  }
}
