import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { NavigatorScreenParams } from '@react-navigation/native';
import { CalendarDays, Flame, Trophy, User, Users } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { CalendarScreen } from '@features/calendar/presentation/screens/CalendarScreen';
import { StreakScreen } from '@features/streak/presentation/screens/StreakScreen';

import { RanksStack, RanksStackParamList } from './RanksStack';
import { GroupsStack } from './GroupsStack';
import { ProfileStack, ProfileStackParamList } from './ProfileStack';

const Tab = createBottomTabNavigator();

export type RootTabParamList = {
  Home: undefined;
  Calendar: undefined;
  Leaderboard: NavigatorScreenParams<RanksStackParamList> | undefined;
  Groups: undefined;
  Profile: NavigatorScreenParams<ProfileStackParamList> | undefined;
};

interface TabIconProps {
  color: string;
  size: number;
}

const renderHomeIcon = ({ color, size }: TabIconProps) => (
  <Flame color={color} size={size} />
);
const renderCalendarIcon = ({ color, size }: TabIconProps) => (
  <CalendarDays color={color} size={size} />
);
const renderLeaderboardIcon = ({ color, size }: TabIconProps) => (
  <Trophy color={color} size={size} />
);
const renderGroupsIcon = ({ color, size }: TabIconProps) => (
  <Users color={color} size={size} />
);
const renderProfileIcon = ({ color, size }: TabIconProps) => (
  <User color={color} size={size} />
);

const renderHiddenTabButton = () => null;
const hiddenTabItemStyle = { display: 'none' } as const;

export function RootTabs(): React.JSX.Element {
  const { theme } = useTheme();
  const { t } = useTranslation();

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: theme.colors.surface,
          borderTopColor: theme.colors.border,
        },
        tabBarActiveTintColor: theme.colors.streak,
        tabBarInactiveTintColor: theme.colors.textMuted,
      }}
    >
      <Tab.Screen
        name="Home"
        component={StreakScreen}
        options={{
          tabBarLabel: t('tabs.home'),
          tabBarIcon: renderHomeIcon,
        }}
      />
      <Tab.Screen
        name="Calendar"
        component={CalendarScreen}
        options={{
          tabBarLabel: t('tabs.calendar'),
          tabBarIcon: renderCalendarIcon,
        }}
      />
      <Tab.Screen
        name="Leaderboard"
        component={RanksStack}
        options={{
          tabBarLabel: t('tabs.leaderboard'),
          tabBarIcon: renderLeaderboardIcon,
        }}
      />
      <Tab.Screen
        name="Groups"
        component={GroupsStack}
        options={{
          tabBarLabel: t('tabs.groups'),
          tabBarIcon: renderGroupsIcon,
          // Hidden from the tab bar; route stays registered so in-app links
          // (e.g. Profile's buddy shortcut) can still navigate to it.
          tabBarButton: renderHiddenTabButton,
          tabBarItemStyle: hiddenTabItemStyle,
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileStack}
        options={{
          tabBarLabel: t('tabs.profile'),
          tabBarIcon: renderProfileIcon,
        }}
      />
    </Tab.Navigator>
  );
}
