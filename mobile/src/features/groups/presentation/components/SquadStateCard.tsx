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
import type { SquadErrorKind } from '../../domain/repository/SquadRepositories';

export function SquadFeedback({ error }: { error: SquadErrorKind }) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  return (
    <Text
      accessibilityLiveRegion="polite"
      style={[theme.typography.body, { color: theme.colors.reset }]}
    >
      {t(`squads.errors.${error}`)}
    </Text>
  );
}

interface Props {
  loading?: boolean;
  error?: SquadErrorKind;
  empty?: string;
  onRetry?: () => void;
}

export function SquadStateCard({ loading, error, empty, onRetry }: Props) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  return (
    <SurfaceCard style={{ gap: theme.spacing.sm }}>
      {loading ? (
        <SkeletonGroup accessibilityLabel={t('groups.loading')}>
          <SkeletonListItem trailing={false} />
        </SkeletonGroup>
      ) : error ? (
        <SquadFeedback error={error} />
      ) : (
        <Text
          accessibilityLiveRegion="polite"
          style={[theme.typography.body, { color: theme.colors.textSecondary }]}
        >
          {empty}
        </Text>
      )}
      {error && onRetry ? (
        <AppButton
          label={t('groups.retry')}
          variant="secondary"
          onPress={onRetry}
        />
      ) : null}
    </SurfaceCard>
  );
}
