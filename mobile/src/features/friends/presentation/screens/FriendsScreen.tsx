import React from 'react';
import { View } from 'react-native';
import { useTheme } from '@core/theme';
import { FriendsList } from '../components/FriendsList';
import { useFriendsScreen } from '../hooks/useFriendsScreen';

export function FriendsScreen(): React.JSX.Element {
  const { theme } = useTheme();
  const page = useFriendsScreen();
  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <FriendsList page={page} />
    </View>
  );
}
