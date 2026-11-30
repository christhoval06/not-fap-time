import { Result } from '@core/errors/AppError';
import { PointsRepository } from '../repository/PointsRepository';

export class GetMyPointsUseCase {
  constructor(private readonly repository: PointsRepository) {}

  execute(): Promise<Result<number>> {
    return this.repository.getMyPoints();
  }
}
