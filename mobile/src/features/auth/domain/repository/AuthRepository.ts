import { Result } from '@core/errors/AppError';

export interface AuthRepository {
  ensureSignedIn(): Promise<Result<string>>;
}
