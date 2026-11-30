import { Result } from '@core/errors/AppError';
import { getTodayDateKey } from '@features/streak/domain/entities/Streak';
import { DailyAnchorLog } from '../entities/DailyAnchors';
import { DailyAnchorsRepository } from '../repository/DailyAnchorsRepository';

export class GetTodayAnchorsUseCase {
  constructor(private readonly repository: DailyAnchorsRepository) {}

  execute(today: Date = new Date()): Promise<Result<DailyAnchorLog>> {
    return this.repository.getLog(getTodayDateKey(today));
  }
}
