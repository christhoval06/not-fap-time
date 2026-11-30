import { AppError, err, ok, Result } from '@core/errors/AppError';
import { LanguagePreference } from '@features/settings/domain/entities/LanguagePreference';
import { LanguagePreferenceRepository } from '@features/settings/domain/repository/LanguagePreferenceRepository';
import { GetLanguagePreferenceUseCase } from '@features/settings/domain/usecases/GetLanguagePreferenceUseCase';
import { SetLanguagePreferenceUseCase } from '@features/settings/domain/usecases/SetLanguagePreferenceUseCase';

type TestPreference = LanguagePreference<'en' | 'es'>;

class InMemoryLanguagePreferenceRepository
  implements LanguagePreferenceRepository<'en' | 'es'>
{
  private preference: TestPreference | null = null;
  failure?: AppError;

  async get(): Promise<Result<TestPreference | null>> {
    return this.failure ? err(this.failure) : ok(this.preference);
  }

  async save(preference: TestPreference): Promise<Result<void>> {
    if (this.failure) {
      return err(this.failure);
    }
    this.preference = preference;
    return ok(undefined);
  }
}

describe('language preference use cases', () => {
  it('defaults to system when no preference is saved', async () => {
    const repo = new InMemoryLanguagePreferenceRepository();
    await expect(
      new GetLanguagePreferenceUseCase(repo).execute(),
    ).resolves.toEqual(ok('system'));
  });

  it('reads back an explicit override and a later return to system', async () => {
    const repo = new InMemoryLanguagePreferenceRepository();
    const get = new GetLanguagePreferenceUseCase(repo);
    const set = new SetLanguagePreferenceUseCase(repo);

    await expect(set.execute('es')).resolves.toEqual(ok(undefined));
    await expect(get.execute()).resolves.toEqual(ok('es'));

    await expect(set.execute('system')).resolves.toEqual(ok(undefined));
    await expect(get.execute()).resolves.toEqual(ok('system'));
  });

  it('surfaces storage failures from both use cases', async () => {
    const repo = new InMemoryLanguagePreferenceRepository();
    const failure = new AppError('UNKNOWN_ERROR', 'Storage unavailable');
    repo.failure = failure;

    await expect(
      new GetLanguagePreferenceUseCase(repo).execute(),
    ).resolves.toEqual(err(failure));
    await expect(
      new SetLanguagePreferenceUseCase(repo).execute('es'),
    ).resolves.toEqual(err(failure));
  });
});
