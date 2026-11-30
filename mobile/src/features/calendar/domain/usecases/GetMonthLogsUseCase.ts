import { Result } from '@core/errors/AppError';
import { CalendarLog } from '../entities/CalendarLog';
import { CalendarRepository } from '../repository/CalendarRepository';

export class GetMonthLogsUseCase {
  constructor(private readonly repository: CalendarRepository) {}

  execute(
    year: number,
    monthIndex: number,
  ): Promise<Result<Record<string, CalendarLog>>> {
    return this.repository.getMonthLogs(year, monthIndex);
  }
}
