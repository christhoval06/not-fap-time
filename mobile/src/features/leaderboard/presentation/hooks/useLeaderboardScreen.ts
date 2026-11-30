import { useCallback, useState } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RanksStackParamList } from '@core/navigation/RanksStack';
import {
  LeaderboardMetric,
  LeaderboardScope,
} from '../../domain/entities/LeaderboardEntry';
import { useLeaderboard } from './useLeaderboard';

export function useLeaderboardScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RanksStackParamList>>();
  const [scope, setScope] = useState<LeaderboardScope>('global');
  const [metric, setMetric] = useState<LeaderboardMetric>('streak');
  const [sosVisible, setSosVisible] = useState(false);
  const rankings = useLeaderboard(metric, scope);
  const { silentRefresh } = rankings;

  useFocusEffect(
    useCallback(() => {
      void silentRefresh();
      const listener = AppState.addEventListener('change', state => {
        if (state === 'active') void silentRefresh();
      });
      return () => listener.remove();
    }, [silentRefresh]),
  );

  return {
    scope,
    setScope,
    metric,
    setMetric,
    rankings,
    sosVisible,
    showSos: () => setSosVisible(true),
    hideSos: () => setSosVisible(false),
    openProfile: () => navigation.getParent()?.navigate('Profile'),
    openSquad: (groupId: string) =>
      navigation.navigate('SquadDetails', { groupId }),
    openFriends: () => navigation.navigate('Friends'),
    openChallenges: () => navigation.navigate('Challenges'),
  };
}
