import React from 'react';
import { Alert, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { AppButton, SurfaceCard } from '@core/ui';
import type { useFriendActions } from '../hooks/useFriendActions';
import { FriendActionError } from './FriendActionError';

export type FriendRow = {
  id: string;
  uid: string;
  handle?: string;
  kind: 'incoming' | 'outgoing' | 'friends';
};

export function FriendListRow({
  item,
  actions,
}: {
  item: FriendRow;
  actions: ReturnType<typeof useFriendActions>;
}) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const name =
    item.handle ??
    t('friends.unlistedMember', { code: item.uid.slice(-6).toUpperCase() });
  const busy = actions.busy === item.id;
  const disabled = actions.busy !== null;

  function confirmRemoval() {
    Alert.alert(
      t('friends.confirmRemove.title'),
      t('friends.confirmRemove.message', { name }),
      [
        { text: t('friends.keep'), style: 'cancel' },
        {
          text: t('friends.remove'),
          style: 'destructive',
          onPress: () => void actions.remove(item.uid),
        },
      ],
    );
  }

  return (
    <SurfaceCard style={{ gap: theme.spacing.sm }}>
      <Text
        style={[
          theme.typography.bodyStrong,
          { color: theme.colors.textPrimary },
        ]}
      >
        {name}
      </Text>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: theme.spacing.sm,
        }}
      >
        {item.kind === 'incoming' ? (
          <>
            <AppButton
              label={t('friends.accept')}
              accessibilityLabel={t('friends.actionLabels.accept', { name })}
              disabled={disabled}
              busy={busy}
              onPress={() =>
                void actions.accept(item.uid, item.id, item.handle)
              }
            />
            <AppButton
              label={t('friends.decline')}
              accessibilityLabel={t('friends.actionLabels.decline', { name })}
              disabled={disabled}
              busy={busy}
              onPress={() => void actions.decline(item.id)}
              variant="secondary"
            />
          </>
        ) : null}
        {item.kind === 'outgoing' ? (
          <AppButton
            label={t('friends.cancel')}
            accessibilityLabel={t('friends.actionLabels.cancel', { name })}
            disabled={disabled}
            busy={busy}
            onPress={() => void actions.cancel(item.id)}
            variant="secondary"
          />
        ) : null}
        {item.kind === 'friends' ? (
          <AppButton
            label={t('friends.remove')}
            accessibilityLabel={t('friends.actionLabels.remove', { name })}
            disabled={disabled}
            busy={busy}
            onPress={confirmRemoval}
            variant="resetOutline"
          />
        ) : null}
      </View>
      {actions.feedback?.key === item.id ? (
        <FriendActionError feedback={actions.feedback} />
      ) : null}
    </SurfaceCard>
  );
}
