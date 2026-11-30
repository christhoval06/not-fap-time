import { AppError, err, Result } from '@core/errors/AppError';
import { isValidPin } from '../entities/AppPin';
import { AppPinRepository } from '../repository/AppPinRepository';

/**
 * Replaces the app-lock PIN after re-checking the current one.
 *
 * Errors: UNAUTHORIZED when `currentPin` is wrong, VALIDATION_ERROR when the
 * new PIN is malformed or the same as the current one.
 */
export class ChangeAppPinUseCase {
  constructor(private readonly repository: AppPinRepository) {}

  async execute(currentPin: string, newPin: string): Promise<Result<void>> {
    if (!isValidPin(newPin)) {
      return err(new AppError('VALIDATION_ERROR', 'PIN must be 4 digits'));
    }
    const stored = await this.repository.getPin();
    if (!stored.ok) {
      return stored;
    }
    if (stored.data !== currentPin) {
      return err(new AppError('UNAUTHORIZED', 'Current PIN is wrong'));
    }
    if (newPin === currentPin) {
      return err(new AppError('VALIDATION_ERROR', 'New PIN matches the current one'));
    }
    return this.repository.setPin(newPin);
  }
}
