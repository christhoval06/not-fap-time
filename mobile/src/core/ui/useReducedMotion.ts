import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/** Returns the OS motion preference. Pass null to wait for the initial reading. */
export function useReducedMotion(): boolean;
export function useReducedMotion(initialValue: null): boolean | null;
export function useReducedMotion(
  initialValue: boolean | null = false,
): boolean | null {
  const [reduced, setReduced] = useState(initialValue);

  useEffect(() => {
    let acceptInitialValue = true;
    const applyInitialValue = (value: boolean) => {
      if (acceptInitialValue) setReduced(value);
    };
    void AccessibilityInfo.isReduceMotionEnabled().then(applyInitialValue, () =>
      applyInitialValue(initialValue ?? true),
    );
    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      value => {
        acceptInitialValue = false;
        setReduced(value);
      },
    );
    return () => {
      acceptInitialValue = false;
      subscription.remove();
    };
  }, [initialValue]);

  return reduced;
}
