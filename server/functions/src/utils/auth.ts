import {HttpsError} from "firebase-functions/v2/https";

const MEMBER_PROVIDERS = ["google.com", "apple.com"];

interface CallerAuth {
  uid: string;
  token: {firebase?: {identities?: Record<string, unknown>}};
}

/**
 * Returns the caller uid, or throws unless they signed in with Apple or
 * Google. Anonymous (guest) tokens have no provider identity.
 * @param {CallerAuth | undefined} auth Callable auth context.
 * @return {string} The caller uid.
 */
export function requireUid(auth: CallerAuth | undefined): string {
  if (!auth?.uid) {
    throw new HttpsError("unauthenticated", "Sign in required");
  }
  const identities = auth.token.firebase?.identities ?? {};
  if (!MEMBER_PROVIDERS.some((provider) => provider in identities)) {
    throw new HttpsError(
      "permission-denied",
      "Sign in with Apple or Google required",
    );
  }
  return auth.uid;
}
