import React, { useEffect, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { useTheme } from '@core/theme';

interface PinDotsProps {
  length: number;
  filled: number;
  hasError: boolean;
  /** Changing this value plays the shake animation. */
  shakeKey: number;
  accessibilityLabel: string;
}

const DOT_SIZE = 16;
const SHAKE_OFFSET = 10;
const SHAKE_STEP_MS = 50;

export function PinDots({
  length,
  filled,
  hasError,
  shakeKey,
  accessibilityLabel,
}: PinDotsProps): React.JSX.Element {
  const { theme } = useTheme();
  const [shake] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (shakeKey === 0) {
      return;
    }
    const step = (toValue: number) =>
      Animated.timing(shake, {
        toValue,
        duration: SHAKE_STEP_MS,
        useNativeDriver: true,
      });
    Animated.sequence([
      step(SHAKE_OFFSET),
      step(-SHAKE_OFFSET),
      step(SHAKE_OFFSET / 2),
      step(-SHAKE_OFFSET / 2),
      step(0),
    ]).start();
  }, [shake, shakeKey]);

  return (
    <Animated.View
      accessible
      accessibilityRole="text"
      accessibilityLabel={accessibilityLabel}
      style={[
        styles.row,
        { gap: theme.spacing.md + theme.spacing.xs },
        { transform: [{ translateX: shake }] },
      ]}
    >
      {Array.from({ length }, (_, slot) => {
        const isFilled = slot < filled;
        const accent = hasError ? theme.colors.reset : theme.colors.streak;
        return (
          <View
            key={`pin-dot-${slot}`}
            style={[
              styles.dot,
              {
                backgroundColor: isFilled ? accent : 'transparent',
                borderColor: hasError || isFilled ? accent : theme.colors.textMuted,
                transform: [{ scale: isFilled ? 1.1 : 1 }],
              },
            ]}
          />
        );
      })}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'center' },
  dot: {
    width: DOT_SIZE,
    height: DOT_SIZE,
    borderRadius: DOT_SIZE / 2,
    borderWidth: 2,
  },
});
