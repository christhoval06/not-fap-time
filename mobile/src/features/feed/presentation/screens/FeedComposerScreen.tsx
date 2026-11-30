import React from 'react';
import { ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { GroupsStackParamList } from '@core/navigation/GroupsStack';
import { useTheme } from '@core/theme';
import { FeedComposerForm } from '../components/FeedComposerForm';
import { useFeedComposer } from '../hooks/useFeedComposer';

export function FeedComposerScreen({
  route,
  navigation,
}: NativeStackScreenProps<GroupsStackParamList, 'FeedComposer'>) {
  const { theme } = useTheme();
  const page = useFeedComposer(route.params.groupId, () => {
    if (navigation.isFocused()) navigation.goBack();
  });
  return (
    <SafeAreaView edges={['bottom']} style={{ flex: 1 }}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={{
          gap: theme.spacing.md,
          padding: theme.spacing.md,
        }}
      >
        <FeedComposerForm page={page} />
      </ScrollView>
    </SafeAreaView>
  );
}
