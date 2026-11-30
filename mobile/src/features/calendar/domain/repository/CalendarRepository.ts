import { Result } from '@core/errors/AppError';
import { CalendarLog } from '../entities/CalendarLog';

export interface CalendarRepository {
  getMonthLogs(
    year: number,
    monthIndex: number,
  ): Promise<Result<Record<string, CalendarLog>>>;
  saveReflection(dateKey: string, note: string): Promise<Result<CalendarLog>>;
}
