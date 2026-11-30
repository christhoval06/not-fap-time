import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  BookOpen,
  Dumbbell,
  Hourglass,
  MessageCircleOff,
  Sparkles,
  Target,
} from 'lucide-react-native';
import { useTheme } from '@core/theme';
import { StatusBadge } from '@core/ui';
import { resolveLocalizedText } from '../../domain/entities/Challenge';
import { ChallengeWithProgress } from '../../domain/entities/ChallengeWithProgress';

const categoryIcons = {
  social: MessageCircleOff,
  screenTime: Hourglass,
  reading: BookOpen,
  exercise: Dumbbell,
  focus: Target,
  other: Sparkles,
};

export function ChallengeCardHeader({
  challenge,
}: {
  challenge: ChallengeWithProgress;
}): React.JSX.Element {
  const { theme } = useTheme();
  const { t, i18n } = useTranslation();
  const daily = challenge.type === 'daily';
  const category = challenge.category ?? 'other';
  const Icon = categoryIcons[category];

  return (
    <>
      {daily ? (
        <View style={[styles.category, { gap: theme.spacing.xs }]}>
          <Icon size={theme.spacing.md} color={theme.colors.textSecondary} />
          <Text
            style={[
              theme.typography.caption,
              { color: theme.colors.textSecondary },
            ]}
          >
            {t(`challenges.categories.${category}`)}
          </Text>
        </View>
      ) : null}
      <View style={[styles.header, { gap: theme.spacing.sm }]}>
        <Text
          style={[
            styles.title,
            theme.typography.h3,
            { color: theme.colors.textPrimary },
          ]}
        >
          {resolveLocalizedText(challenge.title, i18n.language)}
        </Text>
        <StatusBadge
          label={
            daily
              ? t('challenges.pointsPerDay', { count: challenge.pointsPerDay })
              : t('challenges.pointsBadge', { count: challenge.points })
          }
          tone="milestone"
        />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  category: { flexDirection: 'row', alignItems: 'center' },
  header: { flexDirection: 'row', alignItems: 'flex-start' },
  title: { flex: 1 },
});
