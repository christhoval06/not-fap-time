/** Sign-in providers an anonymous account can be linked to. */
export type LinkProvider = 'google' | 'apple';

export interface AccountLinkStatus {
  /** True once at least one provider is linked; the uid never changes. */
  isLinked: boolean;
  linkedProviders: LinkProvider[];
  /** Providers this device can offer (Apple only on supported iOS devices). */
  availableProviders: LinkProvider[];
}
