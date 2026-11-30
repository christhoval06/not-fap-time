import { useCallback, useState } from 'react';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { RootTabParamList } from '@core/navigation/RootTabs';
import { LeaderboardMetric } from '../../domain/entities/LeaderboardEntry';
import { useLeaderboard } from './useLeaderboard';

type LeaderboardTab = LeaderboardMetric | 'challenges';

export function useLeaderboardScreen() {
  const navigation = useNavigation<BottomTabNavigationProp<RootTabParamList>>();
  const [tab, setTab] = useState<LeaderboardTab>('streak');
  const [sosVisible, setSosVisible] = useState(false);
  const rankings = useLeaderboard(tab === 'challenges' ? null : tab);
  const { silentRefresh } = rankings;

  useFocusEffect(
    useCallback(() => {
      void silentRefresh();
    }, [silentRefresh]),
  );

  return {
    tab,
    setTab,
    rankings,
    sosVisible,
    showSos: () => setSosVisible(true),
    hideSos: () => setSosVisible(false),
    openProfile: () => navigation.navigate('Profile'),
  };
}
