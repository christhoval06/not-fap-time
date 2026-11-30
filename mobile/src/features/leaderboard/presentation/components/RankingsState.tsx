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

type Props = {
  state: 'loading' | 'error' | 'standingError' | 'noFriends' | 'empty';
  message?: string;
  onPress?: () => void;
};

export function RankingsState({ state, message, onPress }: Props) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  if (state === 'loading') {
    return (
      <SkeletonGroup
        accessibilityLabel={t('leaderboard.states.loading')}
        style={{ gap: theme.spacing.sm }}
      >
        <SkeletonListItem trailing />
        <SkeletonListItem trailing />
        <SkeletonListItem trailing />
      </SkeletonGroup>
    );
  }

  return (
    <SurfaceCard style={{ gap: theme.spacing.sm }}>
      <Text
        accessibilityLiveRegion="polite"
        style={[theme.typography.body, { color: theme.colors.textSecondary }]}
      >
        {message ?? t(`leaderboard.states.${state}`)}
      </Text>
      {onPress ? (
        <AppButton
          label={t(
            state === 'noFriends' ? 'friends.addTitle' : 'leaderboard.retry',
          )}
          onPress={onPress}
        />
      ) : null}
    </SurfaceCard>
  );
}
