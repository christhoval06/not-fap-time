import { AppError, err, Result } from '@core/errors/AppError';
import { ChallengeWithProgress } from '../entities/ChallengeWithProgress';
import { DailyHabitLog } from '../entities/DailyHabitLog';
import { DailyHabitRepository } from '../repository/DailyHabitRepository';

export class LogDailyHabitUseCase {
  constructor(
    private readonly repository: DailyHabitRepository,
    private readonly todayLocalEpochDay: () => number,
  ) {}

  async execute(
    challenge: ChallengeWithProgress,
  ): Promise<Result<DailyHabitLog>> {
    const day = this.todayLocalEpochDay();
    if (challenge.doneToday) {
      return err(new AppError('CONFLICT', 'Habit already marked done today'));
    }
    if (
      challenge.type !== 'daily' ||
      !challenge.active ||
      challenge.participation !== 'active' ||
      day < challenge.startDay ||
      day > challenge.endDay
    ) {
      return err(
        new AppError('VALIDATION_ERROR', 'Habit cannot be marked done today'),
      );
    }
    return this.repository.logDone(challenge.id, day);
  }
}
