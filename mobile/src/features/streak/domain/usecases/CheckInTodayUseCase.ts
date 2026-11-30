import { ok, Result } from '@core/errors/AppError';
import { getTodayDateKey, Streak } from '../entities/Streak';
import { StreakRepository } from '../repository/StreakRepository';

export class CheckInTodayUseCase {
  constructor(private readonly repository: StreakRepository) {}

  async execute(today: Date = new Date()): Promise<Result<Streak>> {
    const currentResult = await this.repository.getStreak();
    if (!currentResult.ok) {
      return currentResult;
    }

    const todayKey = getTodayDateKey(today);
    const current = currentResult.data;

    if (current.lastCheckInDate === todayKey) {
      return ok(current);
    }

    const nextDays = current.currentDays + 1;
    const updated: Streak = {
      currentDays: nextDays,
      bestDays: Math.max(current.bestDays, nextDays),
      lastCheckInDate: todayKey,
      updatedAt: today,
    };

    return this.repository.saveStreak(updated, 'clean', todayKey);
  }
}
