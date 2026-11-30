import { AppError, err, ok, Result } from '@core/errors/AppError';
import { AuthSessionModel } from '@features/auth/data/models/AuthSessionModel';
import { LinkProvider } from '@features/auth/domain/entities/AccountLink';
import {
  AuthSession,
  isVerifiedSession,
} from '@features/auth/domain/entities/AuthSession';
import { SessionRepository } from '@features/auth/domain/repository/SessionRepository';
import { SignInWithProviderUseCase } from '@features/auth/domain/usecases/SignInWithProviderUseCase';

const verified: AuthSession = { uid: 'u1', isAnonymous: false, providers: ['apple'] };

class FakeSessionRepository implements SessionRepository {
  public calls: LinkProvider[] = [];
  constructor(
    private readonly available: LinkProvider[],
    private readonly result: Result<AuthSession>,
  ) {}
  async getSession(): Promise<Result<AuthSession | null>> {
    return ok(null);
  }
  availableProviders(): LinkProvider[] {
    return this.available;
  }
  async signInWith(provider: LinkProvider): Promise<Result<AuthSession>> {
    this.calls.push(provider);
    return this.result;
  }
}

describe('isVerifiedSession', () => {
  it('accepts a provider-backed member', () => {
    expect(isVerifiedSession(verified)).toBe(true);
  });
  it.each([
    ['signed out', null],
    ['guest', { uid: 'g', isAnonymous: true, providers: [] }],
    ['guest with a stray provider', { uid: 'g', isAnonymous: true, providers: ['google'] }],
    ['no provider', { uid: 'x', isAnonymous: false, providers: [] }],
  ] as const)('rejects %s', (_, session) => {
    expect(isVerifiedSession(session as AuthSession | null)).toBe(false);
  });
});

describe('SignInWithProviderUseCase', () => {
  it('signs in with an available provider', async () => {
    const repo = new FakeSessionRepository(['apple', 'google'], ok(verified));
    const result = await new SignInWithProviderUseCase(repo).execute('apple');
    expect(result).toEqual(ok(verified));
    expect(repo.calls).toEqual(['apple']);
  });

  it('refuses a provider this device cannot offer', async () => {
    const repo = new FakeSessionRepository(['google'], ok(verified));
    const result = await new SignInWithProviderUseCase(repo).execute('apple');
    expect(result.ok).toBe(false);
    expect(!result.ok && result.error.code).toBe('VALIDATION_ERROR');
    expect(repo.calls).toEqual([]);
  });

  it('rejects a session that is still anonymous', async () => {
    const guest = { uid: 'g', isAnonymous: true, providers: [] };
    const repo = new FakeSessionRepository(['google'], ok(guest));
    const result = await new SignInWithProviderUseCase(repo).execute('google');
    expect(!result.ok && result.error.code).toBe('UNAUTHORIZED');
  });

  it('passes a cancellation through unchanged', async () => {
    const cancelled = err(new AppError('CANCELLED', 'closed'));
    const repo = new FakeSessionRepository(['google'], cancelled);
    const result = await new SignInWithProviderUseCase(repo).execute('google');
    expect(!result.ok && result.error.code).toBe('CANCELLED');
  });
});

describe('AuthSessionModel', () => {
  it('maps a signed-out state to null', () => {
    expect(AuthSessionModel.toEntity(null)).toBeNull();
  });
  it('maps Firebase provider ids and ignores unknown ones', () => {
    expect(
      AuthSessionModel.toEntity({
        uid: 'u1',
        isAnonymous: false,
        providerData: [{ providerId: 'apple.com' }, { providerId: 'password' }],
      }),
    ).toEqual(verified);
  });
});
