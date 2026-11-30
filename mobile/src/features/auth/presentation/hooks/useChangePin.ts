import { useCallback, useState } from 'react';
import { container } from '@core/di/container';
import { hapticsService } from '@core/haptics/HapticsService';
import { PIN_LENGTH } from '@features/auth/domain/entities/AppPin';
import { useStoredPin } from './useStoredPin';

export type ChangePinStep = 'current' | 'new' | 'confirm' | 'done';
export type ChangePinError = 'wrongPin' | 'samePin' | 'mismatch' | 'saveFailed';

/** Three-step flow: verify the current PIN, pick a new one, type it again. */
export function useChangePin() {
  const storedPin = useStoredPin();
  const [step, setStep] = useState<ChangePinStep>('current');
  const [entry, setEntry] = useState('');
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [error, setError] = useState<ChangePinError | null>(null);
  const [errorCount, setErrorCount] = useState(0);
  const [saving, setSaving] = useState(false);

  const fail = useCallback((reason: ChangePinError) => {
    setError(reason);
    setErrorCount(count => count + 1);
    hapticsService.error();
  }, []);

  const save = useCallback(
    async (current: string, next: string) => {
      setSaving(true);
      const result = await container.auth.changePin.execute(current, next);
      setSaving(false);
      if (result.ok) {
        hapticsService.success();
        setStep('done');
        return;
      }
      setNewPin('');
      setStep(result.error.code === 'UNAUTHORIZED' ? 'current' : 'new');
      fail(result.error.code === 'UNAUTHORIZED' ? 'wrongPin' : 'saveFailed');
    },
    [fail],
  );

  const complete = useCallback(
    (value: string) => {
      if (step === 'current') {
        if (value !== storedPin) {
          fail('wrongPin');
          return;
        }
        setCurrentPin(value);
        setStep('new');
      } else if (step === 'new') {
        if (value === currentPin) {
          fail('samePin');
          return;
        }
        setNewPin(value);
        setStep('confirm');
      } else if (step === 'confirm') {
        if (value !== newPin) {
          setNewPin('');
          setStep('new');
          fail('mismatch');
          return;
        }
        void save(currentPin, value);
      }
    },
    [currentPin, fail, newPin, save, step, storedPin],
  );

  const pressDigit = useCallback(
    (digit: string) => {
      if (storedPin === null || saving || step === 'done' || entry.length >= PIN_LENGTH) {
        return;
      }
      hapticsService.selection();
      setError(null);
      const next = `${entry}${digit}`;
      if (next.length < PIN_LENGTH) {
        setEntry(next);
        return;
      }
      setEntry('');
      complete(next);
    },
    [complete, entry, saving, step, storedPin],
  );

  const deleteDigit = useCallback(() => {
    hapticsService.tap();
    setError(null);
    setEntry(prev => prev.slice(0, -1));
  }, []);

  return { step, entry, error, errorCount, saving, pressDigit, deleteDigit };
}
