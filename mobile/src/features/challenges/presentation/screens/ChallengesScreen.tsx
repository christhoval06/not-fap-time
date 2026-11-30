import React from 'react';
import { View } from 'react-native';
import { useTheme } from '@core/theme';
import { ChallengesPanel } from '../components/ChallengesPanel';

export function ChallengesScreen(): React.JSX.Element {
  const { theme } = useTheme();
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: theme.colors.background,
        padding: theme.spacing.md,
      }}
    >
      <ChallengesPanel />
    </View>
  );
}
