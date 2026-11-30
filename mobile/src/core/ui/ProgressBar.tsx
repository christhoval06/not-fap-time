import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '@core/theme';

interface ProgressBarProps {
  /** 0..1 */
  progress: number;
  color?: string;
  accessibilityLabel?: string;
}

export function ProgressBar({
  progress,
  color,
  accessibilityLabel,
}: ProgressBarProps): React.JSX.Element {
  const { theme } = useTheme();
  const clamped = Math.min(Math.max(progress, 0), 1);
  const percent = Math.round(clamped * 100);

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: percent }}
      style={[
        styles.track,
        {
          backgroundColor: theme.colors.surfaceElevated,
          borderRadius: theme.radii.pill,
        },
      ]}
    >
      <View
        style={[
          styles.fill,
          {
            width: `${percent}%`,
            backgroundColor: color ?? theme.colors.streak,
            borderRadius: theme.radii.pill,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: 8, overflow: 'hidden' },
  fill: { height: '100%' },
});
