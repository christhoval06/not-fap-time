import React from 'react';
import { Text, TextInput } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { AppButton, SectionHeader, SurfaceCard } from '@core/ui';
import type { useFriendsScreen } from '../hooks/useFriendsScreen';

export function AddFriendCard({
  page,
}: {
  page: ReturnType<typeof useFriendsScreen>;
}) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const { actions, username, changeUsername, sendRequest } = page;
  const sending = actions.busy === 'send';
  const disabled = actions.busy !== null;
  return (
    <SurfaceCard style={{ gap: theme.spacing.sm }}>
      <SectionHeader
        title={t('friends.addTitle')}
        description={t('friends.addDescription')}
      />
      <TextInput
        autoCapitalize="none"
        autoCorrect={false}
        accessibilityLabel={t('friends.username')}
        placeholder={t('friends.username')}
        placeholderTextColor={theme.colors.textMuted}
        value={username}
        onChangeText={changeUsername}
        onSubmitEditing={() => {
          if (!disabled && username.trim()) void sendRequest();
        }}
        returnKeyType="send"
        editable={!disabled}
        style={[
          theme.typography.body,
          {
            color: theme.colors.textPrimary,
            backgroundColor: theme.colors.surfaceElevated,
            borderRadius: theme.radii.sm,
            minHeight: theme.spacing.xxl,
            paddingHorizontal: theme.spacing.md,
          },
        ]}
      />
      <AppButton
        label={t(sending ? 'friends.searching' : 'friends.send')}
        onPress={() => void sendRequest()}
        disabled={disabled || !username.trim()}
        busy={sending}
      />
      {actions.outcome ? (
        <Text
          accessibilityLiveRegion="polite"
          style={[theme.typography.caption, { color: theme.colors.streak }]}
        >
          {t(`friends.outcomes.${actions.outcome}`)}
        </Text>
      ) : null}
    </SurfaceCard>
  );
}
