import { useEffect, useState } from 'react';
import { biometricService } from '@core/security/BiometricService';

/** Whether this device has enrolled Face ID / fingerprint. */
export function useBiometricAvailability(): boolean {
  const [available, setAvailable] = useState(false);

  useEffect(() => {
    let active = true;
    void biometricService.isAvailable().then((value) => {
      if (active) {
        setAvailable(value);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  return available;
}
