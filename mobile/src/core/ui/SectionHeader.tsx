import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@core/theme';

interface SectionHeaderProps {
  title: string;
  trailingLabel?: string;
  description?: string;
}

export function SectionHeader({
  title,
  trailingLabel,
  description,
}: SectionHeaderProps): React.JSX.Element {
  const { theme } = useTheme();

  return (
    <View style={{ gap: theme.spacing.xs }}>
      <View style={[styles.row, { gap: theme.spacing.sm }]}>
        <Text
          accessibilityRole="header"
          style={[
            theme.typography.micro,
            styles.uppercase,
            { color: theme.colors.textSecondary, flexShrink: 1 },
          ]}
        >
          {title}
        </Text>
        {trailingLabel ? (
          <Text
            style={[
              theme.typography.micro,
              styles.uppercase,
              { color: theme.colors.streak, flexShrink: 1 },
            ]}
          >
            {trailingLabel}
          </Text>
        ) : null}
      </View>
      {description ? (
        <Text
          style={[
            theme.typography.caption,
            { color: theme.colors.textSecondary },
          ]}
        >
          {description}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  uppercase: {
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
});
