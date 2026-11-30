import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { ProgressBar, SectionHeader } from '@core/ui';
import { SquadSprint } from '../../domain/entities/Squad';
import { getSprintProgress } from '../../domain/entities/SquadStatus';
import { useUtcSprintClock } from '../hooks/useUtcSprintClock';

export function SquadSprintProgress({ sprint }: { sprint: SquadSprint }) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const progress = getSprintProgress(sprint, useUtcSprintClock());
  const status = progress.complete
    ? t('squads.sprint.complete')
    : t('squads.sprint.day', { day: progress.day, length: sprint.lengthDays });
  return (
    <View style={{ gap: theme.spacing.xs }}>
      <SectionHeader
        title={t('squads.sprint.progress')}
        trailingLabel={status}
      />
      <ProgressBar progress={progress.fraction} accessibilityLabel={status} />
    </View>
  );
}
