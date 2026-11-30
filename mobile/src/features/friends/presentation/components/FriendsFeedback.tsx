import React from 'react';
import { Text } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import {
  AppButton,
  SkeletonGroup,
  SkeletonListItem,
  SurfaceCard,
} from '@core/ui';
import type { useFriendsScreen } from '../hooks/useFriendsScreen';
import { FriendActionError } from './FriendActionError';

export function FriendsFeedback({
  feed,
  feedback,
}: {
  feed: ReturnType<typeof useFriendsScreen>['feed'];
  feedback: ReturnType<typeof useFriendsScreen>['actions']['feedback'];
}) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  return (
    <>
      {feedback ? <FriendActionError feedback={feedback} /> : null}
      {feed.loading && !feed.data ? (
        <SkeletonGroup
          accessibilityLabel={t('friends.loading')}
          style={{ gap: theme.spacing.sm }}
        >
          <SkeletonListItem trailing />
          <SkeletonListItem trailing />
        </SkeletonGroup>
      ) : null}
      {feed.error ? (
        <SurfaceCard style={{ gap: theme.spacing.sm }}>
          <Text
            accessibilityLiveRegion="polite"
            style={[theme.typography.body, { color: theme.colors.reset }]}
          >
            {t('friends.errors.load')}
          </Text>
          <AppButton
            label={t('leaderboard.retry')}
            onPress={() => void feed.refresh()}
            busy={feed.loading}
            disabled={feed.loading}
          />
        </SurfaceCard>
      ) : null}
    </>
  );
}
