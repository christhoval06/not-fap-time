import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { useTheme } from '@core/theme';

export const MIN_TOUCH_TARGET = 44;

interface IconButtonProps {
  icon: React.ReactNode;
  onPress: () => void;
  accessibilityLabel: string;
  accessibilityHint?: string;
  bordered?: boolean;
}

/** Square icon-only button that always meets the 44pt minimum touch target. */
export function IconButton({
  icon,
  onPress,
  accessibilityLabel,
  accessibilityHint,
  bordered = true,
}: IconButtonProps): React.JSX.Element {
  const { theme } = useTheme();

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: bordered
            ? theme.colors.surfaceElevated
            : 'transparent',
          borderColor: bordered ? theme.colors.border : 'transparent',
          borderRadius: theme.radii.pill,
          opacity: pressed ? 0.7 : 1,
        },
      ]}
    >
      {icon}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
