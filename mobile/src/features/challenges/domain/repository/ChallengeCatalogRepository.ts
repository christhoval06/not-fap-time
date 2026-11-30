import { Result } from '@core/errors/AppError';
import { Challenge } from '../entities/Challenge';

export interface ChallengeCatalogRepository {
  getActiveChallenges(): Promise<Result<Challenge[]>>;
}
