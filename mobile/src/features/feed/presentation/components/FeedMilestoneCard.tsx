import React from 'react';
import { Text } from 'react-native';
import { Trophy } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { SurfaceCard } from '@core/ui';
import type { MilestoneDay } from '../../domain/entities/FeedPayload';

export function FeedMilestoneCard({ day }: { day: MilestoneDay }) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  return (
    <SurfaceCard
      elevated
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: theme.spacing.sm,
      }}
    >
      <Trophy size={theme.spacing.lg} color={theme.colors.milestone} />
      <Text
        style={[
          theme.typography.bodyStrong,
          { flex: 1, color: theme.colors.milestone },
        ]}
      >
        {t(`feed.milestones.${day}`)}
      </Text>
    </SurfaceCard>
  );
}
