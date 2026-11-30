import React from 'react';
import { SectionList, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { SectionHeader } from '@core/ui';
import { getFriendSections } from '../hooks/getFriendSections';
import type { useFriendsScreen } from '../hooks/useFriendsScreen';
import { AddFriendCard } from './AddFriendCard';
import { FocusTagSettings } from './FocusTagSettings';
import { FriendListRow } from './FriendListRow';
import { FriendsFeedback } from './FriendsFeedback';

export function FriendsList({
  page,
}: {
  page: ReturnType<typeof useFriendsScreen>;
}) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const { actions, feed } = page;
  return (
    <SectionList
      sections={getFriendSections(feed.data, actions.knownHandles)}
      keyExtractor={item => item.id}
      refreshing={feed.loading && !!feed.data}
      onRefresh={feed.refresh}
      keyboardShouldPersistTaps="handled"
      stickySectionHeadersEnabled={false}
      contentContainerStyle={{
        padding: theme.spacing.md,
        gap: theme.spacing.sm,
      }}
      ListHeaderComponent={
        <View style={{ gap: theme.spacing.sm }}>
          <AddFriendCard page={page} />
          <FriendsFeedback
            feed={feed}
            feedback={
              actions.feedback?.key === 'send' ||
              actions.feedback?.error === 'NOT_FOUND'
                ? actions.feedback
                : null
            }
          />
        </View>
      }
      renderSectionHeader={({ section }) => (
        <View style={{ gap: theme.spacing.xs, paddingTop: theme.spacing.sm }}>
          <SectionHeader title={t(`friends.sections.${section.key}`)} />
          {section.data.length === 0 ? (
            <Text
              style={[
                theme.typography.caption,
                { color: theme.colors.textSecondary },
              ]}
            >
              {t(`friends.empty.${section.key}`)}
            </Text>
          ) : null}
        </View>
      )}
      renderItem={({ item }) => <FriendListRow item={item} actions={actions} />}
      ListFooterComponent={FocusTagSettings}
    />
  );
}
