import { Result } from '@core/errors/AppError';

export interface PointsRepository {
  getMyPoints(): Promise<Result<number>>;
}
