import React from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { useTheme } from '@core/theme';
import { MIN_TOUCH_TARGET } from './IconButton';
import { RowIcon } from './SettingsRow';

interface ToggleRowProps {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  value: boolean;
  onValueChange: (next: boolean) => void;
  disabled?: boolean;
  accessibilityHint?: string;
}

/**
 * Settings row with a switch. The whole row is the touch target and is
 * exposed to screen readers as a single switch with its checked state.
 */
export function ToggleRow({
  title,
  subtitle,
  icon,
  value,
  onValueChange,
  disabled = false,
  accessibilityHint,
}: ToggleRowProps): React.JSX.Element {
  const { theme } = useTheme();

  return (
    <Pressable
      onPress={() => onValueChange(!value)}
      disabled={disabled}
      accessibilityRole="switch"
      accessibilityLabel={title}
      accessibilityHint={accessibilityHint ?? subtitle}
      accessibilityState={{ checked: value, disabled }}
      style={({ pressed }) => [
        styles.row,
        {
          paddingHorizontal: theme.spacing.md,
          paddingVertical: theme.spacing.sm + theme.spacing.xs,
          gap: theme.spacing.md,
          opacity: disabled ? 0.55 : 1,
          backgroundColor: pressed
            ? theme.colors.surfaceElevated
            : 'transparent',
        },
      ]}
    >
      {icon ? <RowIcon>{icon}</RowIcon> : null}
      <View style={styles.text}>
        <Text
          style={[
            theme.typography.bodyStrong,
            { color: theme.colors.textPrimary },
          ]}
        >
          {title}
        </Text>
        {subtitle ? (
          <Text
            style={[
              theme.typography.caption,
              { color: theme.colors.textSecondary },
            ]}
          >
            {subtitle}
          </Text>
        ) : null}
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        disabled={disabled}
        // The row carries the accessible switch; hide the inner one to avoid a duplicate focus stop.
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
        trackColor={{ true: theme.colors.primary, false: theme.colors.border }}
        thumbColor={value ? theme.colors.onPrimary : undefined}
        ios_backgroundColor={theme.colors.border}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: MIN_TOUCH_TARGET + 8,
  },
  text: { flex: 1, gap: 2 },
});
