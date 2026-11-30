import React from 'react';
import {
  AccessibilityRole,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { useTheme } from '@core/theme';
import { MIN_TOUCH_TARGET } from './IconButton';

interface SettingsRowProps {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  /** Custom trailing content (badge, value, check). Replaces the chevron. */
  trailing?: React.ReactNode;
  onPress?: () => void;
  disabled?: boolean;
  showChevron?: boolean;
  accessibilityRole?: AccessibilityRole;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  selected?: boolean;
}

/** One row of a grouped settings list. Pressable when `onPress` is given. */
export function SettingsRow({
  title,
  subtitle,
  icon,
  trailing,
  onPress,
  disabled = false,
  showChevron,
  accessibilityRole,
  accessibilityLabel,
  accessibilityHint,
  selected,
}: SettingsRowProps): React.JSX.Element {
  const { theme } = useTheme();
  const chevron = showChevron ?? (Boolean(onPress) && !trailing);

  const content = (
    <>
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
      {trailing}
      {chevron ? (
        <ChevronRight color={theme.colors.textSecondary} size={18} />
      ) : null}
    </>
  );

  const rowStyle = [
    styles.row,
    {
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.sm + theme.spacing.xs,
      gap: theme.spacing.md,
      opacity: disabled ? 0.55 : 1,
    },
  ];

  if (!onPress) {
    return (
      <View
        accessible
        accessibilityLabel={accessibilityLabel ?? title}
        accessibilityHint={accessibilityHint}
        accessibilityState={{ disabled }}
        style={rowStyle}
      >
        {content}
      </View>
    );
  }

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole={accessibilityRole ?? 'button'}
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityHint={accessibilityHint ?? subtitle}
      accessibilityState={{ disabled, selected }}
      style={({ pressed }) => [
        rowStyle,
        pressed ? { backgroundColor: theme.colors.surfaceElevated } : null,
      ]}
    >
      {content}
    </Pressable>
  );
}

/** Rounded square holding a row's leading icon. Shared with ToggleRow. */
export function RowIcon({
  children,
}: {
  children: React.ReactNode;
}): React.JSX.Element {
  const { theme } = useTheme();
  return (
    <View
      style={[
        styles.icon,
        {
          backgroundColor: theme.colors.surfaceElevated,
          borderRadius: theme.radii.sm,
        },
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: MIN_TOUCH_TARGET + 8,
  },
  text: { flex: 1, gap: 2 },
  icon: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
