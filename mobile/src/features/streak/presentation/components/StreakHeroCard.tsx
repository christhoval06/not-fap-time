import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Award } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { StatusBadge, SurfaceCard } from '@core/ui';
import { buildMilestoneProgress } from '@features/profile/domain/entities/Milestone';
import { StreakRing } from './StreakRing';

interface StreakHeroCardProps {
  days: number;
}

export function StreakHeroCard({ days }: StreakHeroCardProps): React.JSX.Element {
  const { theme } = useTheme();
  const { t } = useTranslation();

  // Same tiers as the Profile badges, so both screens name the same next goal.
  const { next, daysToNext, progressToNext } = buildMilestoneProgress(days, days);
  const percent = Math.min(Math.round(progressToNext * 100), 100);

  const tierLabel =
    days >= 30
      ? t('streak.tierGold')
      : days >= 7
        ? t('streak.tierSilver')
        : t('streak.tierBronze');

  return (
    <SurfaceCard style={{ gap: theme.spacing.md }}>
      <View style={styles.topRow}>
        <StatusBadge
          label={t('streak.momentum')}
          tone="streak"
          outlined
          leading={
            <View
              style={[styles.dot, { backgroundColor: theme.colors.streak }]}
            />
          }
        />
        <StatusBadge
          label={tierLabel}
          tone="milestone"
          outlined
          leading={<Award color={theme.colors.milestone} size={12} />}
        />
      </View>

      <StreakRing days={days} />

      <SurfaceCard elevated style={{ padding: theme.spacing.sm }}>
        <View style={styles.milestoneRow}>
          <View
            style={[
              styles.medalCircle,
              { backgroundColor: `${theme.colors.milestone}20` },
            ]}
          >
            <Award color={theme.colors.milestone} size={16} />
          </View>
          <View style={styles.milestoneText}>
            <Text
              style={[theme.typography.caption, { color: theme.colors.textPrimary }]}
            >
              {next
                ? t('streak.daysToMilestone', {
                    count: daysToNext,
                    tier: t(`profile.milestones.names.${next.id}`),
                    target: next.days,
                  })
                : t('streak.allMilestonesReached')}
            </Text>
            <Text
              style={[theme.typography.micro, { color: theme.colors.textMuted }]}
            >
              {t('streak.milestoneProgress', { percent })}
            </Text>
          </View>
          <Text
            style={[
              theme.typography.caption,
              styles.tabular,
              { color: theme.colors.streak },
            ]}
          >
            {percent}%
          </Text>
        </View>
      </SurfaceCard>
    </SurfaceCard>
  );
}

const styles = StyleSheet.create({
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  milestoneRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  medalCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  milestoneText: { flex: 1, gap: 2 },
  tabular: { fontVariant: ['tabular-nums'] },
});
