import { useCallback, useState } from 'react';
import { hapticsService } from '@core/haptics/HapticsService';
import {
  evaluatePinEntry,
  PIN_LENGTH,
} from '@features/auth/domain/entities/AppPin';

interface UsePinEntryResult {
  pin: string;
  /** Increments on every wrong attempt; drives the shake animation. */
  errorCount: number;
  hasError: boolean;
  pressDigit: (digit: string) => void;
  deleteDigit: () => void;
}

/** `expectedPin` is null while it loads; key presses are ignored until then. */
export function usePinEntry(
  onUnlock: () => void,
  expectedPin: string | null,
): UsePinEntryResult {
  const [pin, setPin] = useState('');
  const [errorCount, setErrorCount] = useState(0);
  const [hasError, setHasError] = useState(false);

  const pressDigit = useCallback(
    (digit: string) => {
      if (expectedPin === null || pin.length >= PIN_LENGTH) {
        return;
      }
      hapticsService.selection();
      const next = `${pin}${digit}`;
      setHasError(false);
      const outcome = evaluatePinEntry(next, expectedPin);
      if (outcome === 'incomplete') {
        setPin(next);
        return;
      }
      setPin('');
      if (outcome === 'match') {
        hapticsService.success();
        onUnlock();
      } else {
        setHasError(true);
        setErrorCount((count) => count + 1);
        hapticsService.error();
      }
    },
    [expectedPin, onUnlock, pin],
  );

  const deleteDigit = useCallback(() => {
    hapticsService.tap();
    setHasError(false);
    setPin((prev) => prev.slice(0, -1));
  }, []);

  return { pin, errorCount, hasError, pressDigit, deleteDigit };
}
