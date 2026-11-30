import React from 'react';
import { I18nManager, Text, View } from 'react-native';
import {
  ChevronLeft,
  ChevronRight,
  Lock,
  Trophy,
  Users,
} from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { SettingsRow, SurfaceCard } from '@core/ui';

interface Props {
  openFriends: () => void;
  openChallenges: () => void;
}

export function RankingsFooter({ openFriends, openChallenges }: Props) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const LinkChevron = I18nManager.isRTL ? ChevronLeft : ChevronRight;
  const chevron = (
    <LinkChevron size={theme.spacing.md} color={theme.colors.textSecondary} />
  );
  return (
    <View style={{ gap: theme.spacing.sm }}>
      <SurfaceCard style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
        <Lock size={theme.spacing.lg} color={theme.colors.primary} />
        <View style={{ flex: 1, gap: theme.spacing.xs }}>
          <Text
            style={[
              theme.typography.bodyStrong,
              { color: theme.colors.textPrimary },
            ]}
          >
            {t('leaderboard.privacyTitle')}
          </Text>
          <Text
            style={[
              theme.typography.caption,
              { color: theme.colors.textSecondary },
            ]}
          >
            {t('leaderboard.privacyDescription')}
          </Text>
        </View>
      </SurfaceCard>
      <SurfaceCard style={{ padding: theme.spacing.xs }}>
        <SettingsRow
          title={t('leaderboard.tabs.challenges')}
          subtitle={t('leaderboard.challengesLink')}
          icon={
            <Trophy size={theme.spacing.md} color={theme.colors.milestone} />
          }
          trailing={chevron}
          onPress={openChallenges}
        />
      </SurfaceCard>
      <SurfaceCard style={{ padding: theme.spacing.xs }}>
        <SettingsRow
          title={t('friends.title')}
          subtitle={t('leaderboard.friendsLink')}
          icon={<Users size={theme.spacing.md} color={theme.colors.primary} />}
          trailing={chevron}
          onPress={openFriends}
        />
      </SurfaceCard>
    </View>
  );
}
