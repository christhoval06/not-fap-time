import React from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { GroupsStackParamList } from '@core/navigation/GroupsStack';
import { useTheme } from '@core/theme';
import { FeedCommentCard } from '../components/FeedCommentCard';
import { FeedCommentForm } from '../components/FeedCommentForm';
import { FeedThreadHeader } from '../components/FeedThreadHeader';
import { useFeedPostActions } from '../hooks/useFeedPostActions';
import { useFeedThread } from '../hooks/useFeedThread';

export function FeedPostScreen({
  route,
  navigation,
}: NativeStackScreenProps<GroupsStackParamList, 'FeedPost'>) {
  const { theme } = useTheme();
  const page = useFeedThread(route.params.groupId, route.params.postId);
  const actions = useFeedPostActions(page.patchPost, () => {
    if (navigation.isFocused()) navigation.goBack();
  });
  return (
    <SafeAreaView edges={['bottom']} style={{ flex: 1 }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <FlatList
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl
              refreshing={page.loading && !!page.thread}
              onRefresh={() => void page.refresh()}
              tintColor={theme.colors.primary}
              colors={[theme.colors.primary]}
              progressBackgroundColor={theme.colors.surface}
            />
          }
          contentContainerStyle={{
            gap: theme.spacing.md,
            padding: theme.spacing.md,
          }}
          data={page.thread?.comments}
          keyExtractor={comment => comment.id}
          ListHeaderComponent={
            <FeedThreadHeader page={page} actions={actions} />
          }
          renderItem={({ item }) => (
            <FeedCommentCard
              comment={item}
              onDelete={() => page.confirmDeleteComment(item)}
              retryKey={() => void page.retryKey()}
            />
          )}
        />
        {page.thread?.post ? <FeedCommentForm page={page} /> : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
