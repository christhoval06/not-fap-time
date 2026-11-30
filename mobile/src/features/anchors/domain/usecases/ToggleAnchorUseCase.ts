import { Result } from '@core/errors/AppError';
import { getTodayDateKey } from '@features/streak/domain/entities/Streak';
import { AnchorId, DailyAnchorLog, toggleAnchor } from '../entities/DailyAnchors';
import { DailyAnchorsRepository } from '../repository/DailyAnchorsRepository';

export class ToggleAnchorUseCase {
  constructor(private readonly repository: DailyAnchorsRepository) {}

  async execute(
    id: AnchorId,
    today: Date = new Date(),
  ): Promise<Result<DailyAnchorLog>> {
    const current = await this.repository.getLog(getTodayDateKey(today));
    if (!current.ok) {
      return current;
    }
    return this.repository.saveLog(toggleAnchor(current.data, id));
  }
}
