import { Result } from '@core/errors/AppError';
import { AuthSession } from '../entities/AuthSession';
import { SessionRepository } from '../repository/SessionRepository';

export class GetAuthSessionUseCase {
  constructor(private readonly repository: SessionRepository) {}

  execute(): Promise<Result<AuthSession | null>> {
    return this.repository.getSession();
  }
}
