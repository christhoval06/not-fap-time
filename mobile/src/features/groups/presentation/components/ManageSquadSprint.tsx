import React from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { AppButton, SectionHeader, SurfaceCard } from '@core/ui';
import {
  SPRINT_LENGTHS,
  SquadSprint,
  SquadSprintLength,
} from '../../domain/entities/Squad';
import { SquadSprintProgress } from './SquadSprintProgress';

interface Props {
  sprint: SquadSprint | null;
  busy?: boolean;
  onSet?: (length: SquadSprintLength | null) => void;
}

export function ManageSquadSprint({ sprint, busy, onSet }: Props) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  return (
    <SurfaceCard style={{ gap: theme.spacing.sm }}>
      {sprint ? (
        <SquadSprintProgress sprint={sprint} />
      ) : (
        <>
          <SectionHeader title={t('squads.sprint.progress')} />
          <Text
            style={[
              theme.typography.body,
              { color: theme.colors.textSecondary },
            ]}
          >
            {t('squads.sprint.none')}
          </Text>
        </>
      )}
      {onSet ? (
        sprint ? (
          <AppButton
            label={t('squads.sprint.end')}
            disabled={busy}
            variant="resetOutline"
            onPress={() => onSet(null)}
          />
        ) : (
          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              gap: theme.spacing.sm,
            }}
          >
            {SPRINT_LENGTHS.map(length => (
              <AppButton
                key={length}
                label={t('squads.sprint.start', { count: length })}
                variant="secondary"
                disabled={busy}
                onPress={() => onSet(length)}
              />
            ))}
          </View>
        )
      ) : null}
    </SurfaceCard>
  );
}
