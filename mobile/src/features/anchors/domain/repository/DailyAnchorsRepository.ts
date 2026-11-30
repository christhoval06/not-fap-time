import { Result } from '@core/errors/AppError';
import { DailyAnchorLog } from '../entities/DailyAnchors';

export interface DailyAnchorsRepository {
  /** Returns the log for `dateKey`, or an empty log if none was saved. */
  getLog(dateKey: string): Promise<Result<DailyAnchorLog>>;
  saveLog(log: DailyAnchorLog): Promise<Result<DailyAnchorLog>>;
}
