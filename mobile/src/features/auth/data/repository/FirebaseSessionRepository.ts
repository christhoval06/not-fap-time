import {
  getAuth,
  linkWithCredential,
  onAuthStateChanged,
  signInWithCredential,
} from '@react-native-firebase/auth';
import type { AuthCredential } from '@react-native-firebase/auth';
import { AppError, err, ok, Result } from '@core/errors/AppError';
import { LinkProvider } from '@features/auth/domain/entities/AccountLink';
import { AuthSession } from '@features/auth/domain/entities/AuthSession';
import { SessionRepository } from '@features/auth/domain/repository/SessionRepository';
import { ProviderCredentialSource } from '../datasources/ProviderCredentialSource';
import { AuthSessionModel } from '../models/AuthSessionModel';

/** The provider account already has its own member; sign into that one instead. */
const ALREADY_IN_USE_CODES = [
  'auth/credential-already-in-use',
  'auth/email-already-in-use',
];

const errorCode = (error: unknown): string =>
  (error as { code?: string })?.code ?? '';

/** Dev builds only: the error code and message, never tokens or user data. */
function logSignInFailure(provider: LinkProvider, stage: string, error: unknown) {
  if (__DEV__) {
    const message = (error as { message?: string })?.message ?? String(error);
    console.warn(`[auth] ${provider} ${stage} failed: ${errorCode(error)} ${message}`);
  }
}

export class FirebaseSessionRepository implements SessionRepository {
  constructor(
    private readonly sources: Record<LinkProvider, ProviderCredentialSource>,
  ) {}

  getSession(): Promise<Result<AuthSession | null>> {
    // The first auth-state event fires once the persisted user is restored.
    return new Promise(resolve => {
      const unsubscribe = onAuthStateChanged(getAuth(), user => {
        unsubscribe();
        resolve(ok(AuthSessionModel.toEntity(user)));
      });
    });
  }

  availableProviders(): LinkProvider[] {
    return (Object.keys(this.sources) as LinkProvider[]).filter(provider =>
      this.sources[provider].isAvailable(),
    );
  }

  async signInWith(provider: LinkProvider): Promise<Result<AuthSession>> {
    const credential = await this.sources[provider].getCredential();
    if (!credential.ok) {
      if (credential.error.code !== 'CANCELLED') {
        logSignInFailure(provider, 'provider sheet', credential.error.cause);
      }
      return credential;
    }

    try {
      const auth = getAuth();
      const current = auth.currentUser;
      const user = current?.isAnonymous
        ? await this.upgradeGuest(provider, current, credential.data)
        : (await signInWithCredential(auth, credential.data)).user;
      const session = AuthSessionModel.toEntity(user);
      return session
        ? ok(session)
        : err(new AppError('UNAUTHORIZED', 'Sign-in returned no user'));
    } catch (error) {
      logSignInFailure(provider, 'Firebase sign-in', error);
      if (error instanceof AppError) {
        return err(error);
      }
      const code = errorCode(error);
      if (code === 'auth/network-request-failed') {
        return err(new AppError('NETWORK_ERROR', 'Sign-in failed offline', error));
      }
      return err(new AppError('UNAUTHORIZED', 'Sign-in failed', error));
    }
  }

  /**
   * A guest account from an older app version keeps its uid (and streak data)
   * by linking. If the provider account already exists, sign into it instead.
   */
  private async upgradeGuest(
    provider: LinkProvider,
    guest: NonNullable<ReturnType<typeof getAuth>['currentUser']>,
    credential: AuthCredential,
  ) {
    try {
      const { user } = await linkWithCredential(guest, credential);
      // Refresh the ID token so Firestore rules see the linked identity.
      await user.getIdToken(true);
      await user.reload();
      return getAuth().currentUser ?? user;
    } catch (error) {
      if (!ALREADY_IN_USE_CODES.includes(errorCode(error))) {
        throw error;
      }
      logSignInFailure(provider, 'guest link (account exists, signing in)', error);
    }
    // Apple tokens carry a one-time nonce, and Firebase rejects a token that was
    // already sent with the link attempt, so Apple needs a fresh one.
    let signInCredential = credential;
    if (provider === 'apple') {
      const fresh = await this.sources.apple.getCredential();
      if (!fresh.ok) {
        throw fresh.error;
      }
      signInCredential = fresh.data;
    }
    return (await signInWithCredential(getAuth(), signInCredential)).user;
  }
}
