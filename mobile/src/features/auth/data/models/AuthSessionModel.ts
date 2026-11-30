import { AuthSession } from '@features/auth/domain/entities/AuthSession';
import { AccountLinkModel } from './AccountLinkModel';

/** The subset of a Firebase user this model reads. */
export interface FirebaseUserLike {
  uid: string;
  isAnonymous: boolean;
  providerData: ReadonlyArray<{ providerId: string }>;
}

export const AuthSessionModel = {
  toEntity(user: FirebaseUserLike | null): AuthSession | null {
    if (!user) {
      return null;
    }
    return {
      uid: user.uid,
      isAnonymous: user.isAnonymous,
      providers: AccountLinkModel.toLinkedProviders(
        user.providerData.map(info => info.providerId),
      ),
    };
  },
};
