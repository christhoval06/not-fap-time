import React from 'react';
import { StyleSheet, TextInput, TextInputProps } from 'react-native';
import { useTheme } from '@core/theme';

export function AppTextField({ style, multiline, ...props }: TextInputProps) {
  const { theme } = useTheme();
  return (
    <TextInput
      {...props}
      multiline={multiline}
      placeholderTextColor={theme.colors.textMuted}
      style={[
        theme.typography.body,
        {
          color: theme.colors.textPrimary,
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
          borderWidth: StyleSheet.hairlineWidth,
          borderRadius: theme.radii.md,
          padding: theme.spacing.sm,
          minHeight: multiline
            ? theme.spacing.xxl + theme.spacing.lg
            : theme.spacing.xxl,
          textAlignVertical: multiline ? 'top' : 'center',
        },
        style,
      ]}
    />
  );
}
