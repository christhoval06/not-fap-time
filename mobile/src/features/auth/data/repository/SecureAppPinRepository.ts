import { AppError, err, ok, Result } from '@core/errors/AppError';
import { DEFAULT_APP_PIN, isValidPin } from '@features/auth/domain/entities/AppPin';
import { AppPinRepository } from '@features/auth/domain/repository/AppPinRepository';
import { SecurePinDataSource } from '../datasources/SecurePinDataSource';

export class SecureAppPinRepository implements AppPinRepository {
  constructor(private readonly store: SecurePinDataSource) {}

  async getPin(): Promise<Result<string>> {
    try {
      const stored = await this.store.read();
      return ok(stored !== null && isValidPin(stored) ? stored : DEFAULT_APP_PIN);
    } catch (e) {
      return err(new AppError('UNKNOWN_ERROR', 'Could not read the PIN', e));
    }
  }

  async setPin(pin: string): Promise<Result<void>> {
    if (!isValidPin(pin)) {
      return err(new AppError('VALIDATION_ERROR', 'PIN must be 4 digits'));
    }
    if (!this.store.available) {
      return err(new AppError('UNKNOWN_ERROR', 'Secure PIN storage is unavailable'));
    }
    try {
      await this.store.write(pin);
      return ok(undefined);
    } catch (e) {
      return err(new AppError('UNKNOWN_ERROR', 'Could not save the PIN', e));
    }
  }
}
