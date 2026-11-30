import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { ProgressBar, StatusBadge, SurfaceCard } from '@core/ui';
import { resolveLocalizedText } from '../../domain/entities/Challenge';
import { ChallengeWithProgress } from '../../domain/entities/ChallengeWithProgress';
import { ChallengeActions } from './ChallengeActions';
import { ChallengeCardHeader } from './ChallengeCardHeader';

interface ChallengeCardProps {
  challenge: ChallengeWithProgress;
  busy: boolean;
  actionError?: string;
  onJoin: () => void;
  onLeave: () => void;
  onMarkDone: () => void;
}

export function ChallengeCard({
  challenge,
  busy,
  actionError,
  onJoin,
  onLeave,
  onMarkDone,
}: ChallengeCardProps): React.JSX.Element {
  const { theme } = useTheme();
  const { t, i18n } = useTranslation();
  const { description, points, participation, progress, target, daysLeft } =
    challenge;
  const daily = challenge.type === 'daily';
  const progressLabel = t(
    daily ? 'challenges.habitProgress' : 'challenges.progress',
    {
      progress,
      count: target,
    },
  );

  return (
    <SurfaceCard style={{ gap: theme.spacing.sm }}>
      <ChallengeCardHeader challenge={challenge} />
      <Text
        style={[theme.typography.body, { color: theme.colors.textSecondary }]}
      >
        {resolveLocalizedText(description, i18n.language)}
      </Text>

      <ProgressBar
        progress={progress / target}
        accessibilityLabel={progressLabel}
      />
      <View style={[styles.details, { gap: theme.spacing.xs }]}>
        <Text
          style={[theme.typography.caption, { color: theme.colors.textMuted }]}
        >
          {progressLabel}
        </Text>
        {participation === 'completed' ? (
          <StatusBadge
            label={
              daily
                ? t('challenges.habitCompleted')
                : t('challenges.completed', { count: points })
            }
            tone="streak"
          />
        ) : (
          <Text
            style={[
              theme.typography.caption,
              { color: theme.colors.textSecondary },
            ]}
          >
            {t('challenges.daysLeft', { count: daysLeft })}
          </Text>
        )}
        {daily && points > 0 ? (
          <StatusBadge
            label={t('challenges.habitBonus', { count: points })}
            tone="milestone"
          />
        ) : null}
      </View>
      {actionError ? (
        <Text
          accessibilityLiveRegion="polite"
          style={[theme.typography.body, { color: theme.colors.reset }]}
        >
          {actionError}
        </Text>
      ) : null}
      <ChallengeActions
        challenge={challenge}
        busy={busy}
        onJoin={onJoin}
        onLeave={onLeave}
        onMarkDone={onMarkDone}
      />
    </SurfaceCard>
  );
}

const styles = StyleSheet.create({
  details: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
