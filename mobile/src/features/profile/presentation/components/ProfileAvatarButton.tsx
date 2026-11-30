import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Pencil } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { Avatar } from '@features/profile/domain/entities/Avatar';
import { AvatarView } from './AvatarView';

const SIZE = 64;

interface ProfileAvatarButtonProps {
  avatar: Avatar;
  onPress: () => void;
}

/** Avatar with a small edit badge; the whole avatar is the touch target. */
export function ProfileAvatarButton({
  avatar,
  onPress,
}: ProfileAvatarButtonProps): React.JSX.Element {
  const { theme } = useTheme();
  const { t } = useTranslation();

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={t('profile.avatar.edit')}
      accessibilityHint={t('profile.avatar.editHint')}
      style={({ pressed }) => [styles.wrap, { opacity: pressed ? 0.8 : 1 }]}
    >
      <AvatarView avatar={avatar} size={SIZE} />
      <View
        style={[
          styles.badge,
          {
            backgroundColor: theme.colors.primary,
            borderColor: theme.colors.surface,
          },
        ]}
      >
        <Pencil color={theme.colors.onPrimary} size={12} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { width: SIZE, height: SIZE },
  badge: {
    position: 'absolute',
    end: -2,
    bottom: -2,
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
