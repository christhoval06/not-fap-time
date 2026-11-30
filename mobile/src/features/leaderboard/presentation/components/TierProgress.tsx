import React from 'react';
import { useTranslation } from 'react-i18next';
import { ProgressBar, SectionHeader } from '@core/ui';
import { TierProgress as Progress } from '../../domain/entities/Tier';

export function TierProgress({ progress }: { progress: Progress }) {
  const { t } = useTranslation();
  const { next } = progress;
  const label = next
    ? t('leaderboard.nextTier', {
        count: next.days,
        tier: t(`leaderboard.tiers.${next.tier}.name`),
      })
    : t('leaderboard.highestTier');
  return (
    <>
      <SectionHeader
        title={label}
        trailingLabel={
          next ? t('leaderboard.daysLeft', { count: next.daysLeft }) : undefined
        }
      />
      <ProgressBar progress={progress.progress} accessibilityLabel={label} />
    </>
  );
}
