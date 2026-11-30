import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@core/theme';
import { SectionHeader } from './SectionHeader';

interface SettingsGroupProps {
  title: string;
  /** Short note shown under the group, e.g. what a setting protects. */
  footer?: string;
  children: React.ReactNode;
}

/**
 * Grouped list container (iOS-settings style): a section header, one card,
 * and hairline dividers between rows.
 */
export function SettingsGroup({
  title,
  footer,
  children,
}: SettingsGroupProps): React.JSX.Element {
  const { theme } = useTheme();
  const rows = React.Children.toArray(children).filter(Boolean);

  return (
    <View style={{ gap: theme.spacing.sm }}>
      <SectionHeader title={title} />
      <View
        style={[
          styles.card,
          {
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.border,
            borderRadius: theme.radii.lg,
          },
        ]}
      >
        {rows.map((row, index) => (
          <View key={index}>
            {index > 0 ? (
              <View
                style={[
                  styles.divider,
                  {
                    backgroundColor: theme.colors.border,
                    marginStart: theme.spacing.md,
                  },
                ]}
              />
            ) : null}
            {row}
          </View>
        ))}
      </View>
      {footer ? (
        <Text
          style={[
            theme.typography.caption,
            {
              color: theme.colors.textSecondary,
              paddingHorizontal: theme.spacing.xs,
            },
          ]}
        >
          {footer}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, overflow: 'hidden' },
  divider: { height: StyleSheet.hairlineWidth },
});
