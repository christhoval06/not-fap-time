import { Result } from '@core/errors/AppError';
import { AppPinRepository } from '../repository/AppPinRepository';

export class GetAppPinUseCase {
  constructor(private readonly repository: AppPinRepository) {}

  execute(): Promise<Result<string>> {
    return this.repository.getPin();
  }
}
