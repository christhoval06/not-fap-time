import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { User } from 'lucide-react-native';
import { useTheme } from '@core/theme';
import { useHeaderAvatar } from './HeaderAvatarContext';
import { IconButton, MIN_TOUCH_TARGET } from './IconButton';

const APP_ICON = require('../../../assets/brand/app-icon.png');

interface AppHeaderProps {
  title: string;
  subtitle?: string;
  sosLabel: string;
  onPressSos: () => void;
  onPressProfile: () => void;
  /** Replaces the user's avatar / default profile icon (e.g. a settings gear). */
  trailingIcon?: React.ReactNode;
  /** Fallback screen-reader label when there is no avatar label. */
  trailingAccessibilityLabel: string;
  sosAccessibilityHint?: string;
}

export function AppHeader({
  title,
  subtitle,
  sosLabel,
  onPressSos,
  onPressProfile,
  trailingIcon,
  trailingAccessibilityLabel,
  sosAccessibilityHint,
}: AppHeaderProps): React.JSX.Element {
  const { theme } = useTheme();
  // Injected by the app (HeaderAvatarProvider); falls back to a generic icon.
  const headerAvatar = useHeaderAvatar();
  const avatarIcon = trailingIcon
    ? undefined
    : headerAvatar?.render(MIN_TOUCH_TARGET - 4);

  return (
    <View
      style={[
        styles.container,
        { gap: theme.spacing.sm, paddingVertical: theme.spacing.sm },
      ]}
    >
      <View style={[styles.brand, { gap: theme.spacing.sm }]}>
        <Image
          accessible={false}
          source={APP_ICON}
          style={[styles.logo, { borderRadius: theme.radii.sm }]}
        />
        <View style={styles.title}>
          <Text
            accessibilityRole="header"
            numberOfLines={1}
            style={[
              theme.typography.h3,
              styles.title,
              { color: theme.colors.textPrimary },
            ]}
          >
            {title}
          </Text>
          {subtitle ? (
            <Text
              accessibilityRole="header"
              style={[
                theme.typography.caption,
                { color: theme.colors.textSecondary },
              ]}
            >
              {subtitle}
            </Text>
          ) : null}
        </View>
      </View>

      <View style={[styles.actions, { gap: theme.spacing.sm }]}>
        <Pressable
          onPress={onPressSos}
          accessibilityRole="button"
          accessibilityLabel={sosLabel}
          accessibilityHint={sosAccessibilityHint}
          style={({ pressed }) => [
            styles.sosPill,
            {
              backgroundColor: `${theme.colors.reset}1A`,
              borderColor: `${theme.colors.reset}55`,
              borderRadius: theme.radii.pill,
              paddingHorizontal: theme.spacing.md,
              gap: theme.spacing.xs,
              opacity: pressed ? 0.8 : 1,
            },
          ]}
        >
          <View
            style={[styles.sosDot, { backgroundColor: theme.colors.reset }]}
          />
          <Text
            style={[theme.typography.caption, { color: theme.colors.reset }]}
          >
            {sosLabel}
          </Text>
        </Pressable>

        <IconButton
          onPress={onPressProfile}
          bordered={!avatarIcon}
          accessibilityLabel={
            (avatarIcon ? headerAvatar?.accessibilityLabel : undefined) ??
            trailingAccessibilityLabel
          }
          icon={
            trailingIcon ??
            avatarIcon ?? <User color={theme.colors.textSecondary} size={18} />
          }
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brand: { flexDirection: 'row', alignItems: 'center', flexShrink: 1 },
  title: { flexShrink: 1 },
  logo: { width: 36, height: 36 },
  actions: { flexDirection: 'row', alignItems: 'center' },
  sosPill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    minHeight: MIN_TOUCH_TARGET,
  },
  sosDot: { width: 6, height: 6, borderRadius: 3 },
});
