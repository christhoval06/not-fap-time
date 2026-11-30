import React from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { useTheme } from '@core/theme';

interface PageIndicatorProps {
  count: number;
  /** Scroll offset in pages (0..count-1), driven by the pager. */
  progress: ReturnType<typeof Animated.divide>;
  accessibilityLabel: string;
}

const DOT = 8;
const ACTIVE_WIDTH = 28;

export function PageIndicator({
  count,
  progress,
  accessibilityLabel,
}: PageIndicatorProps): React.JSX.Element {
  const { theme } = useTheme();

  return (
    <View
      accessible
      accessibilityLabel={accessibilityLabel}
      style={[styles.row, { gap: theme.spacing.sm }]}
    >
      {Array.from({ length: count }, (_, i) => {
        const inputRange = [i - 1, i, i + 1];
        const width = progress.interpolate({
          inputRange,
          outputRange: [DOT, ACTIVE_WIDTH, DOT],
          extrapolate: 'clamp',
        });
        const opacity = progress.interpolate({
          inputRange,
          outputRange: [0.35, 1, 0.35],
          extrapolate: 'clamp',
        });
        return (
          <Animated.View
            key={`page-dot-${i}`}
            style={[
              styles.dot,
              { width, opacity, backgroundColor: theme.colors.streak },
            ]}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'center' },
  dot: { height: DOT, borderRadius: DOT / 2 },
});
