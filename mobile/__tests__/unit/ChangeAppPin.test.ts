import { ok, Result } from '@core/errors/AppError';
import { SecurePinDataSource } from '@features/auth/data/datasources/SecurePinDataSource';
import { SecureAppPinRepository } from '@features/auth/data/repository/SecureAppPinRepository';
import { DEFAULT_APP_PIN, isValidPin } from '@features/auth/domain/entities/AppPin';
import { AppPinRepository } from '@features/auth/domain/repository/AppPinRepository';
import { ChangeAppPinUseCase } from '@features/auth/domain/usecases/ChangeAppPinUseCase';

class InMemoryAppPinRepository implements AppPinRepository {
  constructor(public pin: string = DEFAULT_APP_PIN) {}
  async getPin(): Promise<Result<string>> {
    return ok(this.pin);
  }
  async setPin(pin: string): Promise<Result<void>> {
    this.pin = pin;
    return ok(undefined);
  }
}

class FakePinStore implements SecurePinDataSource {
  constructor(public value: string | null = null, public available = true) {}
  async read() {
    return this.value;
  }
  async write(pin: string) {
    this.value = pin;
  }
}

describe('isValidPin', () => {
  it('accepts exactly four digits', () => {
    expect(isValidPin('0420')).toBe(true);
    expect(isValidPin('123')).toBe(false);
    expect(isValidPin('12345')).toBe(false);
    expect(isValidPin('12a4')).toBe(false);
  });
});

describe('ChangeAppPinUseCase', () => {
  it('saves the new PIN when the current one is right', async () => {
    const repo = new InMemoryAppPinRepository();
    const result = await new ChangeAppPinUseCase(repo).execute(DEFAULT_APP_PIN, '9876');
    expect(result.ok).toBe(true);
    expect(repo.pin).toBe('9876');
  });

  it('rejects a wrong current PIN', async () => {
    const repo = new InMemoryAppPinRepository('5555');
    const result = await new ChangeAppPinUseCase(repo).execute('1234', '9876');
    expect(result.ok ? null : result.error.code).toBe('UNAUTHORIZED');
    expect(repo.pin).toBe('5555');
  });

  it('rejects a malformed or unchanged new PIN', async () => {
    const repo = new InMemoryAppPinRepository();
    const useCase = new ChangeAppPinUseCase(repo);
    const short = await useCase.execute(DEFAULT_APP_PIN, '12');
    const same = await useCase.execute(DEFAULT_APP_PIN, DEFAULT_APP_PIN);
    expect(short.ok ? null : short.error.code).toBe('VALIDATION_ERROR');
    expect(same.ok ? null : same.error.code).toBe('VALIDATION_ERROR');
  });
});

describe('SecureAppPinRepository', () => {
  it('returns the default PIN until one is stored', async () => {
    const store = new FakePinStore();
    const repo = new SecureAppPinRepository(store);
    expect(await repo.getPin()).toEqual(ok(DEFAULT_APP_PIN));
    await repo.setPin('2468');
    expect(store.value).toBe('2468');
    expect(await repo.getPin()).toEqual(ok('2468'));
  });

  it('fails to save when secure storage is unavailable', async () => {
    const repo = new SecureAppPinRepository(new FakePinStore(null, false));
    const result = await repo.setPin('2468');
    expect(result.ok ? null : result.error.code).toBe('UNKNOWN_ERROR');
  });

  it('falls back to the default when a stored value is corrupt', async () => {
    const repo = new SecureAppPinRepository(new FakePinStore('xx'));
    expect(await repo.getPin()).toEqual(ok(DEFAULT_APP_PIN));
  });
});
