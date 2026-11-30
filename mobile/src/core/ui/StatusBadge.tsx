import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@core/theme';

export type BadgeTone =
  | 'primary'
  | 'streak'
  | 'milestone'
  | 'reset'
  | 'neutral';

interface StatusBadgeProps {
  label: string;
  tone?: BadgeTone;
  leading?: React.ReactNode;
  outlined?: boolean;
}

export function StatusBadge({
  label,
  tone = 'neutral',
  leading,
  outlined = false,
}: StatusBadgeProps): React.JSX.Element {
  const { theme } = useTheme();

  const toneColorMap: Record<BadgeTone, string> = {
    primary: theme.colors.primary,
    streak: theme.colors.streak,
    milestone: theme.colors.milestone,
    reset: theme.colors.reset,
    neutral: theme.colors.textSecondary,
  };

  const accent = toneColorMap[tone];

  return (
    <View
      style={[
        styles.pill,
        {
          backgroundColor: `${accent}20`,
          borderColor: outlined ? `${accent}66` : 'transparent',
          borderWidth: outlined ? 1 : 0,
          borderRadius: theme.radii.pill,
          paddingHorizontal: theme.spacing.sm,
          paddingVertical: theme.spacing.xs,
          gap: theme.spacing.xs,
        },
      ]}
    >
      {leading}
      <Text style={[theme.typography.micro, { color: accent }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
  },
});
