import React from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { AppHeader, SectionHeader, SegmentedControl } from '@core/ui';
import { ChallengesPanel } from '@features/challenges/presentation/components/ChallengesPanel';
import { SosBreathingModal } from '@features/sos/presentation/components/SosBreathingModal';
import { LeaderboardRankings } from '../components/LeaderboardRankings';
import { useLeaderboardScreen } from '../hooks/useLeaderboardScreen';

export function LeaderboardScreen(): React.JSX.Element {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const { tab, setTab, rankings, sosVisible, showSos, hideSos, openProfile } =
    useLeaderboardScreen();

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
        trailingAccessibilityLabel={t('tabs.profile')}
        sosLabel={t('header.urgeSos')}
        onPressSos={showSos}
        onPressProfile={openProfile}
      />

      <View style={{ marginVertical: theme.spacing.sm, gap: theme.spacing.sm }}>
        <SegmentedControl
          value={tab}
          onChange={setTab}
          segments={[
            { value: 'streak', label: t('leaderboard.tabs.streaks') },
            { value: 'points', label: t('leaderboard.tabs.points') },
            { value: 'challenges', label: t('leaderboard.tabs.challenges') },
          ]}
        />
        {tab !== 'challenges' ? (
          <SectionHeader
            title={t(
              tab === 'points'
                ? 'leaderboard.pointsTitle'
                : 'leaderboard.title',
            )}
          />
        ) : null}
      </View>

      {tab === 'challenges' ? (
        <ChallengesPanel />
      ) : (
        <LeaderboardRankings metric={tab} rankings={rankings} />
      )}

      <SosBreathingModal visible={sosVisible} onClose={hideSos} />
    </SafeAreaView>
  );
}
