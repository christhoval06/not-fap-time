import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { ManageSquadScreen } from '@features/groups/presentation/screens/ManageSquadScreen';
import { GroupChatScreen } from '@features/chat/presentation/screens/GroupChatScreen';
import { GroupsScreen } from '@features/groups/presentation/screens/GroupsScreen';
import { FeedComposerScreen } from '@features/feed/presentation/screens/FeedComposerScreen';
import { FeedPostScreen } from '@features/feed/presentation/screens/FeedPostScreen';

export type GroupsStackParamList = {
  GroupsList: undefined;
  FeedComposer: { groupId?: string };
  FeedPost: { groupId: string; postId: string };
  ManageSquad: { groupId: string };
  GroupChat: { groupId: string; groupName: string };
};

const Stack = createNativeStackNavigator<GroupsStackParamList>();

export function GroupsStack(): React.JSX.Element {
  const { theme } = useTheme();
  const { t } = useTranslation();
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        headerStyle: { backgroundColor: theme.colors.background },
        headerTintColor: theme.colors.textPrimary,
        contentStyle: { backgroundColor: theme.colors.background },
        headerBackButtonDisplayMode: 'minimal',
      }}
    >
      <Stack.Screen name="GroupsList" component={GroupsScreen} />
      <Stack.Screen name="GroupChat" component={GroupChatScreen} />
      <Stack.Screen
        name="FeedComposer"
        component={FeedComposerScreen}
        options={{ headerShown: true, title: t('feed.composerTitle') }}
      />
      <Stack.Screen
        name="FeedPost"
        component={FeedPostScreen}
        options={{ headerShown: true, title: t('feed.postTitle') }}
      />
      <Stack.Screen
        name="ManageSquad"
        component={ManageSquadScreen}
        options={{ headerShown: true, title: t('squads.manageTitle') }}
      />
    </Stack.Navigator>
  );
}
