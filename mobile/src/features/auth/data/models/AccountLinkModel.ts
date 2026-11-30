import { LinkProvider } from '@features/auth/domain/entities/AccountLink';

const PROVIDER_IDS: Record<string, LinkProvider> = {
  'google.com': 'google',
  'apple.com': 'apple',
};

export const AccountLinkModel = {
  /** Maps Firebase `providerData[].providerId` values to linked providers. */
  toLinkedProviders(providerIds: readonly string[]): LinkProvider[] {
    const linked = providerIds
      .map((id) => PROVIDER_IDS[id])
      .filter((p): p is LinkProvider => p !== undefined);
    return [...new Set(linked)];
  },
};
