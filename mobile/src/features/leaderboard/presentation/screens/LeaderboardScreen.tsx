import React from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { AppHeader } from '@core/ui';
import { SosBreathingModal } from '@features/sos/presentation/components/SosBreathingModal';
import { LeaderboardFilters } from '../components/LeaderboardFilters';
import { SquadRankings } from '../components/SquadRankings';
import { LeaderboardRankings } from '../components/LeaderboardRankings';
import { useLeaderboardScreen } from '../hooks/useLeaderboardScreen';

export function LeaderboardScreen(): React.JSX.Element {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const page = useLeaderboardScreen();
  return (
    <SafeAreaView
      edges={['top']}
      style={{
        flex: 1,
        backgroundColor: theme.colors.background,
        paddingHorizontal: theme.spacing.md,
      }}
    >
      <AppHeader
        title={t('header.title')}
        subtitle={t('leaderboard.title')}
        trailingAccessibilityLabel={t('tabs.profile')}
        sosLabel={t('header.urgeSos')}
        onPressSos={page.showSos}
        onPressProfile={page.openProfile}
      />
      <LeaderboardFilters
        scope={page.scope}
        metric={page.metric}
        friendCount={page.rankings.friendCount}
        onScopeChange={page.setScope}
        onMetricChange={page.setMetric}
      />
      {page.scope === 'squads' ? (
        <SquadRankings openSquad={page.openSquad} />
      ) : (
        <LeaderboardRankings
          scope={page.scope}
          metric={page.metric}
          rankings={page.rankings}
          openFriends={page.openFriends}
          openChallenges={page.openChallenges}
        />
      )}
      <SosBreathingModal visible={page.sosVisible} onClose={page.hideSos} />
    </SafeAreaView>
  );
}
