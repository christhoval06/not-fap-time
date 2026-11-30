import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { ChangePinScreen } from '@features/auth/presentation/screens/ChangePinScreen';
import { ProfileScreen } from '@features/profile/presentation/screens/ProfileScreen';
import { SettingsScreen } from '@features/settings/presentation/screens/SettingsScreen';

export type ProfileStackParamList = {
  ProfileHome: undefined;
  Settings: undefined;
  ChangePin: undefined;
};

const Stack = createNativeStackNavigator<ProfileStackParamList>();

export function ProfileStack(): React.JSX.Element {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="ProfileHome" component={ProfileScreen} />
      <Stack.Screen name="Settings" component={SettingsScreen} />
      <Stack.Screen name="ChangePin" component={ChangePinScreen} />
    </Stack.Navigator>
  );
}
