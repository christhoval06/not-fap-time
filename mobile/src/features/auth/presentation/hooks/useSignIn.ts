import { useMemo, useRef, useState } from 'react';
import { container } from '@core/di/container';
import type { ErrorCode } from '@core/errors/AppError';
import { hapticsService } from '@core/haptics/HapticsService';
import type { LinkProvider } from '@features/auth/domain/entities/AccountLink';

/** null = stay silent (the user closed the provider sheet). */
const errorKeys: Partial<Record<ErrorCode, string | null>> = {
  CANCELLED: null,
  NETWORK_ERROR: 'auth.signIn.errors.network',
};

export function useSignIn(onSignedIn: () => void) {
  const providers = useMemo(
    () => container.auth.signIn.availableProviders(),
    [],
  );
  const [signingIn, setSigningIn] = useState<LinkProvider | null>(null);
  const [error, setError] = useState<string | null>(null);
  const busy = useRef(false);

  const signIn = async (provider: LinkProvider) => {
    if (busy.current) {
      return;
    }
    busy.current = true;
    setSigningIn(provider);
    setError(null);
    try {
      const result = await container.auth.signIn.execute(provider);
      if (result.ok) {
        hapticsService.success();
        onSignedIn();
        return;
      }
      const key = errorKeys[result.error.code];
      setError(key === undefined ? 'auth.signIn.errors.generic' : key);
    } finally {
      busy.current = false;
      setSigningIn(null);
    }
  };

  return { providers, signingIn, error, signIn };
}
