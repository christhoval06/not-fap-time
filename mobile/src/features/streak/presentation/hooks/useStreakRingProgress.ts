import { useEffect, useState } from 'react';
import { Animated, Easing } from 'react-native';
import { useReducedMotion } from '@core/ui/useReducedMotion';

const PROGRESS_DURATION_MS = 550;

export function useStreakRingProgress(target: number): Animated.Value {
  const [progress] = useState(() => new Animated.Value(0));
  const reducedMotion = useReducedMotion(null);

  useEffect(() => {
    if (reducedMotion === null) return;

    if (reducedMotion) {
      progress.setValue(target);
      return;
    }

    const animation = Animated.timing(progress, {
      toValue: target,
      duration: PROGRESS_DURATION_MS,
      easing: Easing.out(Easing.cubic),
      // The native Animated driver does not support SVG strokeDashoffset.
      useNativeDriver: false,
      isInteraction: false,
    });
    animation.start();
    return () => animation.stop();
  }, [progress, reducedMotion, target]);

  return progress;
}
