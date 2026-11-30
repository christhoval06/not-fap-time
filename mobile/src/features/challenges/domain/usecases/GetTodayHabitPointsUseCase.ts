import { Result } from '@core/errors/AppError';
import { DailyHabitRepository } from '../repository/DailyHabitRepository';

export class GetTodayHabitPointsUseCase {
  constructor(
    private readonly repository: DailyHabitRepository,
    private readonly todayLocalEpochDay: () => number,
  ) {}

  execute(): Promise<Result<number>> {
    return this.repository.getHabitPointsForDay(this.todayLocalEpochDay());
  }
}
