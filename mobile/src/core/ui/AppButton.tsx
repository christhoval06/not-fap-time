import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { useTheme } from '@core/theme';

export type ButtonVariant = 'primary' | 'secondary' | 'resetOutline' | 'inverse';

interface AppButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
  busy?: boolean;
  accessibilityLabel?: string;
}

export function AppButton({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  leading,
  trailing,
  busy = false,
  accessibilityLabel,
}: AppButtonProps): React.JSX.Element {
  const { theme } = useTheme();

  const backgroundColor =
    variant === 'primary'
      ? theme.colors.primary
      : variant === 'inverse'
      ? theme.colors.textPrimary
      : variant === 'secondary'
      ? theme.colors.surfaceElevated
      : `${theme.colors.reset}14`;

  const borderColor =
    variant === 'resetOutline' ? `${theme.colors.reset}66` : 'transparent';

  const textColor =
    variant === 'primary'
      ? theme.colors.onPrimary
      : variant === 'inverse'
      ? theme.colors.background
      : variant === 'resetOutline'
      ? theme.colors.reset
      : theme.colors.streak;

  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled, busy }}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor,
          borderColor,
          borderWidth: variant === 'resetOutline' ? 1 : 0,
          borderRadius: theme.radii.md,
          paddingVertical: theme.spacing.md,
          paddingHorizontal: theme.spacing.md,
          gap: theme.spacing.sm,
          opacity: disabled ? 0.65 : pressed ? 0.85 : 1,
        },
      ]}
    >
      {leading}
      <Text
        style={[
          theme.typography.bodyStrong,
          styles.label,
          { color: textColor },
        ]}
      >
        {label}
      </Text>
      {trailing}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  label: { flexShrink: 1, textAlign: 'center' },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
  },
});
