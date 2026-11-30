import React from 'react';
import { useTheme } from '@core/theme';
import { useAuthGate } from '../hooks/useAuthGate';
import { SignInScreen } from '../screens/SignInScreen';

/** Renders `children` only for members signed in with Apple or Google. */
export function AuthGate({ children }: { children: React.ReactNode }): React.JSX.Element | null {
  const { themeReady } = useTheme();
  const { state, onSignedIn } = useAuthGate();

  if (state === 'loading' || !themeReady) {
    return null;
  }
  if (state === 'signedOut') {
    return <SignInScreen onSignedIn={onSignedIn} />;
  }
  return <>{children}</>;
}
