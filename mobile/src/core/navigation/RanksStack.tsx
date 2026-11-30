import React from 'react';
import { I18nManager } from 'react-native';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { IconButton } from '@core/ui';
import { ChallengesScreen } from '@features/challenges/presentation/screens/ChallengesScreen';
import { FriendsScreen } from '@features/friends/presentation/screens/FriendsScreen';
import { LeaderboardScreen } from '@features/leaderboard/presentation/screens/LeaderboardScreen';

export type RanksStackParamList = {
  LeaderboardHome: undefined;
  Challenges: undefined;
  Friends: undefined;
};

const Stack = createNativeStackNavigator<RanksStackParamList>();

export function RanksStack(): React.JSX.Element {
  const { theme } = useTheme();
  const { t } = useTranslation();

  return (
    <Stack.Navigator
      screenOptions={{
        headerBackButtonDisplayMode: 'minimal',
        headerBackVisible: false,
        headerLeft: renderBackButton,
        headerStyle: { backgroundColor: theme.colors.background },
        headerTintColor: theme.colors.textPrimary,
        contentStyle: { backgroundColor: theme.colors.background },
      }}
    >
      <Stack.Screen
        name="LeaderboardHome"
        component={LeaderboardScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="Challenges"
        component={ChallengesScreen}
        options={{ title: t('leaderboard.tabs.challenges') }}
      />
      <Stack.Screen
        name="Friends"
        component={FriendsScreen}
        options={{ title: t('friends.title') }}
      />
    </Stack.Navigator>
  );
}

function renderBackButton() {
  return <RanksBackButton />;
}

function RanksBackButton() {
  const navigation = useNavigation();
  const { theme } = useTheme();
  const { t } = useTranslation();
  const Chevron = I18nManager.isRTL ? ChevronRight : ChevronLeft;
  return (
    <IconButton
      bordered={false}
      accessibilityLabel={t('leaderboard.back')}
      onPress={navigation.goBack}
      icon={
        <Chevron size={theme.spacing.lg} color={theme.colors.textPrimary} />
      }
    />
  );
}
