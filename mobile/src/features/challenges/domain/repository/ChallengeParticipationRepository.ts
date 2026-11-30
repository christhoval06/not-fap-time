import { Result } from '@core/errors/AppError';
import { ChallengeProgress } from '../entities/ChallengeProgress';

export interface ChallengeParticipationRepository {
  getMyProgress(): Promise<Result<ChallengeProgress[]>>;
  join(id: string): Promise<Result<void>>;
  leave(id: string): Promise<Result<void>>;
}
