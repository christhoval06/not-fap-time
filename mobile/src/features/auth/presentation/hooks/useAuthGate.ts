import { useCallback, useEffect, useState } from 'react';
import { container } from '@core/di/container';
import { isVerifiedSession } from '@features/auth/domain/entities/AuthSession';

export type AuthGateState = 'loading' | 'signedOut' | 'signedIn';

/** Restores the persisted session once; guests and signed-out users must sign in. */
export function useAuthGate() {
  const [state, setState] = useState<AuthGateState>('loading');

  useEffect(() => {
    let active = true;
    void container.auth.getSession.execute().then(result => {
      if (active) {
        setState(result.ok && isVerifiedSession(result.data) ? 'signedIn' : 'signedOut');
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const onSignedIn = useCallback(() => setState('signedIn'), []);
  return { state, onSignedIn };
}
