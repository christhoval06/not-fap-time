import React from 'react';
import { Text } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import {
  AppButton,
  SkeletonGroup,
  SkeletonListItem,
  SkeletonText,
  SurfaceCard,
} from '@core/ui';

export function FeedNotice({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  return (
    <SurfaceCard style={{ gap: theme.spacing.sm }}>
      <Text
        accessibilityLiveRegion="polite"
        style={[theme.typography.body, { color: theme.colors.textSecondary }]}
      >
        {message}
      </Text>
      {onRetry ? (
        <AppButton
          variant="secondary"
          label={t('feed.retry')}
          onPress={onRetry}
        />
      ) : null}
    </SurfaceCard>
  );
}

export function FeedSkeleton() {
  const { theme } = useTheme();
  const { t } = useTranslation();
  return (
    <SkeletonGroup
      accessibilityLabel={t('feed.loading')}
      style={{ gap: theme.spacing.sm }}
    >
      <SurfaceCard style={{ gap: theme.spacing.md }}>
        <SkeletonListItem avatarSize={theme.spacing.xl} />
        <SkeletonText lineHeight={theme.spacing.sm} />
      </SurfaceCard>
      <SurfaceCard style={{ gap: theme.spacing.md }}>
        <SkeletonListItem avatarSize={theme.spacing.xl} />
        <SkeletonText lineHeight={theme.spacing.sm} />
      </SurfaceCard>
    </SkeletonGroup>
  );
}
