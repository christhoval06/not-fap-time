import { useCallback, useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { hapticsService } from '@core/haptics/HapticsService';
import { biometricService } from '@core/security/BiometricService';
import { useBiometricAvailability } from './useBiometricAvailability';

interface UseBiometricUnlockResult {
  /** True when biometrics are enabled by the user and enrolled on the device. */
  available: boolean;
  prompt: () => Promise<void>;
}

/**
 * Offers biometric unlock when the user enabled it. Prompts automatically
 * once per mount, as soon as the app is in the foreground (a prompt fired
 * while still backgrounded fails silently), and again on demand.
 */
export function useBiometricUnlock(
  enabled: boolean,
  reason: string,
  onUnlock: () => void,
): UseBiometricUnlockResult {
  const deviceSupports = useBiometricAvailability();
  const available = enabled && deviceSupports;
  const promptingRef = useRef(false);
  const autoPromptedRef = useRef(false);

  const prompt = useCallback(async () => {
    if (promptingRef.current) {
      return;
    }
    promptingRef.current = true;
    try {
      if (await biometricService.authenticate(reason)) {
        hapticsService.success();
        onUnlock();
      }
    } finally {
      promptingRef.current = false;
    }
  }, [onUnlock, reason]);

  useEffect(() => {
    if (!available || autoPromptedRef.current) {
      return;
    }
    const autoPrompt = () => {
      autoPromptedRef.current = true;
      void prompt();
    };
    if (AppState.currentState === 'active') {
      autoPrompt();
      return;
    }
    const subscription = AppState.addEventListener('change', (next) => {
      if (next === 'active' && !autoPromptedRef.current) {
        autoPrompt();
      }
    });
    return () => subscription.remove();
  }, [available, prompt]);

  return { available, prompt };
}
