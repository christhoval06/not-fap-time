import { Result } from '@core/errors/AppError';
import { CalendarLog } from '../entities/CalendarLog';
import { CalendarRepository } from '../repository/CalendarRepository';

export class SaveReflectionUseCase {
  constructor(private readonly repository: CalendarRepository) {}

  execute(dateKey: string, note: string): Promise<Result<CalendarLog>> {
    return this.repository.saveReflection(dateKey, note.trim());
  }
}
