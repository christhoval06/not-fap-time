import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { GroupChatScreen } from '@features/chat/presentation/screens/GroupChatScreen';
import { GroupsScreen } from '@features/groups/presentation/screens/GroupsScreen';

export type GroupsStackParamList = {
  GroupsList: undefined;
  GroupChat: { groupId: string; groupName: string };
};

const Stack = createNativeStackNavigator<GroupsStackParamList>();

export function GroupsStack(): React.JSX.Element {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="GroupsList" component={GroupsScreen} />
      <Stack.Screen name="GroupChat" component={GroupChatScreen} />
    </Stack.Navigator>
  );
}
