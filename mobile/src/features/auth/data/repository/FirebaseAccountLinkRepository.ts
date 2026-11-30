import { getAuth, linkWithCredential } from '@react-native-firebase/auth';
import { AppError, err, ok, Result } from '@core/errors/AppError';
import {
  AccountLinkStatus,
  LinkProvider,
} from '@features/auth/domain/entities/AccountLink';
import { AccountLinkRepository } from '@features/auth/domain/repository/AccountLinkRepository';
import { AuthRepository } from '@features/auth/domain/repository/AuthRepository';
import { ProviderCredentialSource } from '../datasources/ProviderCredentialSource';
import { AccountLinkModel } from '../models/AccountLinkModel';

const CONFLICT_CODES = [
  'auth/credential-already-in-use',
  'auth/email-already-in-use',
  'auth/account-exists-with-different-credential',
];

export class FirebaseAccountLinkRepository implements AccountLinkRepository {
  constructor(
    private readonly authRepository: AuthRepository,
    private readonly sources: Record<LinkProvider, ProviderCredentialSource>,
  ) {}

  async getLinkStatus(): Promise<Result<AccountLinkStatus>> {
    const authResult = await this.authRepository.ensureSignedIn();
    if (!authResult.ok) {
      return authResult;
    }
    return ok(this.currentStatus());
  }

  async linkWith(provider: LinkProvider): Promise<Result<AccountLinkStatus>> {
    const authResult = await this.authRepository.ensureSignedIn();
    if (!authResult.ok) {
      return authResult;
    }

    const credential = await this.sources[provider].getCredential();
    if (!credential.ok) {
      return credential;
    }

    try {
      const user = getAuth().currentUser;
      if (!user) {
        return err(new AppError('UNAUTHORIZED', 'Not signed in'));
      }
      await linkWithCredential(user, credential.data);
      // Refresh the ID token so Firestore rules see the new linked identity.
      await user.getIdToken(true);
      await user.reload();
      return ok(this.currentStatus());
    } catch (error) {
      const code = (error as { code?: string })?.code ?? '';
      if (CONFLICT_CODES.includes(code)) {
        return err(
          new AppError('CONFLICT', 'This account is already used by another member', error),
        );
      }
      if (code === 'auth/provider-already-linked') {
        return ok(this.currentStatus());
      }
      return err(new AppError('UNAUTHORIZED', 'Could not link account', error));
    }
  }

  private currentStatus(): AccountLinkStatus {
    const user = getAuth().currentUser;
    const linkedProviders = AccountLinkModel.toLinkedProviders(
      (user?.providerData ?? []).map((info) => info.providerId),
    );
    const availableProviders = (Object.keys(this.sources) as LinkProvider[]).filter(
      (provider) => this.sources[provider].isAvailable(),
    );
    return {
      isLinked: linkedProviders.length > 0,
      linkedProviders,
      availableProviders,
    };
  }
}
