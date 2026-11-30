import { LinkProvider } from './AccountLink';

/** The signed-in member. `uid` is stable across app restarts and devices. */
export interface AuthSession {
  uid: string;
  /** Legacy guest accounts; they must sign in with a provider before using the app. */
  isAnonymous: boolean;
  providers: LinkProvider[];
}

/** Only provider-backed accounts may use the app. */
export function isVerifiedSession(session: AuthSession | null): boolean {
  return session !== null && !session.isAnonymous && session.providers.length > 0;
}
