import { useEffect, useState } from 'react';
import { container } from '@core/di/container';
import { DEFAULT_APP_PIN } from '@features/auth/domain/entities/AppPin';

/** The PIN to check entries against; null while it loads from secure storage. */
export function useStoredPin(): string | null {
  const [pin, setPin] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void container.auth.getPin.execute().then(result => {
      if (active) {
        // Never lock the user out: fall back to the default PIN if storage fails.
        setPin(result.ok ? result.data : DEFAULT_APP_PIN);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  return pin;
}
