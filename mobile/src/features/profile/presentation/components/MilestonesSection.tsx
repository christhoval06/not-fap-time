import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Trophy,
} from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import {
  MIN_TOUCH_TARGET,
  ProgressBar,
  SectionHeader,
  SurfaceCard,
} from '@core/ui';
import { MilestoneProgress } from '@features/profile/domain/entities/Milestone';
import { MilestoneIcon } from './MilestoneIcon';

interface MilestonesSectionProps {
  progress: MilestoneProgress;
}

/**
 * The next milestone gets the spotlight; earned badges collapse into one
 * expandable row so they celebrate without crowding the screen.
 */
export function MilestonesSection({
  progress,
}: MilestonesSectionProps): React.JSX.Element {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const [showEarned, setShowEarned] = useState(false);
  const { next, earned, total } = progress;
  const percent = Math.round(progress.progressToNext * 100);

  return (
    <View style={{ gap: theme.spacing.sm }}>
      <SectionHeader
        title={t('profile.milestones.title')}
        trailingLabel={t('profile.milestones.count', {
          earned: earned.length,
          total,
        })}
      />

      <SurfaceCard style={{ gap: theme.spacing.md }}>
        {next ? (
          <View style={{ gap: theme.spacing.sm }}>
            <View style={[styles.row, { gap: theme.spacing.md }]}>
              <View
                style={[
                  styles.icon,
                  {
                    backgroundColor: theme.colors.surfaceElevated,
                    borderRadius: theme.radii.md,
                  },
                ]}
              >
                <MilestoneIcon
                  id={next.id}
                  color={theme.colors.streak}
                  size={22}
                />
              </View>
              <View style={styles.flex}>
                <Text
                  style={[
                    theme.typography.micro,
                    styles.upper,
                    { color: theme.colors.textSecondary },
                  ]}
                >
                  {t('profile.milestones.next')}
                </Text>
                <Text
                  style={[
                    theme.typography.h3,
                    { color: theme.colors.textPrimary },
                  ]}
                >
                  {t(`profile.milestones.names.${next.id}`)}
                </Text>
                <Text
                  style={[
                    theme.typography.caption,
                    { color: theme.colors.textSecondary },
                  ]}
                >
                  {t('profile.milestones.tierDays', { count: next.days })}
                </Text>
              </View>
              <Text
                style={[
                  theme.typography.h2,
                  styles.tabular,
                  { color: theme.colors.textPrimary },
                ]}
              >
                {t('profile.milestones.percent', { percent })}
              </Text>
            </View>
            <ProgressBar
              progress={progress.progressToNext}
              accessibilityLabel={t('profile.milestones.progressA11y', {
                percent,
                name: t(`profile.milestones.names.${next.id}`),
              })}
            />
            <Text
              style={[
                theme.typography.caption,
                { color: theme.colors.textSecondary },
              ]}
            >
              {earned.length === 0
                ? t('profile.milestones.noneYet')
                : t('profile.milestones.daysToGo', {
                    count: progress.daysToNext,
                  })}
            </Text>
          </View>
        ) : (
          <View style={[styles.row, { gap: theme.spacing.md }]}>
            <Trophy color={theme.colors.streak} size={22} />
            <View style={styles.flex}>
              <Text
                style={[
                  theme.typography.h3,
                  { color: theme.colors.textPrimary },
                ]}
              >
                {t('profile.milestones.allDone')}
              </Text>
              <Text
                style={[
                  theme.typography.caption,
                  { color: theme.colors.textSecondary },
                ]}
              >
                {t('profile.milestones.allDoneBody')}
              </Text>
            </View>
          </View>
        )}

        {earned.length > 0 ? (
          <View
            style={[styles.divider, { backgroundColor: theme.colors.border }]}
          />
        ) : null}

        {earned.length > 0 ? (
          <Pressable
            onPress={() => setShowEarned(v => !v)}
            accessibilityRole="button"
            accessibilityState={{ expanded: showEarned }}
            style={[styles.row, styles.toggle, { gap: theme.spacing.sm }]}
          >
            <Text
              style={[
                theme.typography.bodyStrong,
                styles.flex,
                { color: theme.colors.textPrimary },
              ]}
            >
              {showEarned
                ? t('profile.milestones.hideEarned')
                : t('profile.milestones.showEarned', { count: earned.length })}
            </Text>
            {showEarned ? (
              <ChevronUp color={theme.colors.textSecondary} size={18} />
            ) : (
              <ChevronDown color={theme.colors.textSecondary} size={18} />
            )}
          </Pressable>
        ) : null}

        {showEarned
          ? earned.map(tier => {
              const name = t(`profile.milestones.names.${tier.id}`);
              const days = t('profile.milestones.tierDays', {
                count: tier.days,
              });
              return (
                <View
                  key={tier.id}
                  accessible
                  accessibilityLabel={t('profile.milestones.earnedA11y', {
                    name,
                    days,
                  })}
                  style={[styles.row, { gap: theme.spacing.md }]}
                >
                  <MilestoneIcon
                    id={tier.id}
                    color={theme.colors.textSecondary}
                  />
                  <View style={styles.flex}>
                    <Text
                      style={[
                        theme.typography.body,
                        { color: theme.colors.textPrimary },
                      ]}
                    >
                      {name}
                    </Text>
                    <Text
                      style={[
                        theme.typography.caption,
                        { color: theme.colors.textSecondary },
                      ]}
                    >
                      {days}
                    </Text>
                  </View>
                  <CheckCircle2 color={theme.colors.streak} size={18} />
                </View>
              );
            })
          : null}
      </SurfaceCard>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
  icon: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  upper: { textTransform: 'uppercase', letterSpacing: 0.6 },
  tabular: { fontVariant: ['tabular-nums'] },
  divider: { height: StyleSheet.hairlineWidth },
  toggle: { minHeight: MIN_TOUCH_TARGET },
});
