import React, { useCallback, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, KeyRound, Lock, Send, UserPlus } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { GroupsStackParamList } from '@core/navigation/GroupsStack';
import { useTheme } from '@core/theme';
import { StatusBadge } from '@core/ui';
import { MessageListSkeleton } from '../components/MessageListSkeleton';
import { ChatMessage } from '@features/chat/domain/entities/ChatMessage';
import { InviteModal } from '@features/groups/presentation/components/InviteModal';
import { MessageBubble } from '../components/MessageBubble';
import { useChat } from '../hooks/useChat';

const renderSeparator = () => <View style={styles.separator} />;

export function GroupChatScreen(): React.JSX.Element {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const navigation = useNavigation();
  const route = useRoute<RouteProp<GroupsStackParamList, 'GroupChat'>>();
  const { groupId, groupName } = route.params;

  const { messages, loading, sending, error, keyStatus, sendMessage } =
    useChat(groupId);
  const [draft, setDraft] = useState('');
  const [inviteVisible, setInviteVisible] = useState(false);
  const canSend = keyStatus !== 'awaiting_key';

  const handleSend = () => {
    const text = draft;
    if (!text.trim() || sending || !canSend) {
      return;
    }
    setDraft('');
    void sendMessage(text);
  };

  const renderItem = useCallback(
    ({ item }: { item: ChatMessage }) => <MessageBubble message={item} />,
    [],
  );

  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      style={[styles.container, { backgroundColor: theme.colors.background }]}
    >
      <View
        style={[
          styles.header,
          {
            borderBottomColor: theme.colors.border,
            paddingHorizontal: theme.spacing.md,
          },
        ]}
      >
        <Pressable onPress={() => navigation.goBack()} hitSlop={10}>
          <ArrowLeft color={theme.colors.textPrimary} size={22} />
        </Pressable>
        <View style={styles.headerCenter}>
          <Text
            numberOfLines={1}
            style={[theme.typography.h3, { color: theme.colors.textPrimary }]}
          >
            {groupName}
          </Text>
          <StatusBadge
            label={t('chat.encryptedBadge')}
            tone="streak"
            leading={<Lock color={theme.colors.streak} size={10} />}
          />
        </View>
        <Pressable
          onPress={() => setInviteVisible(true)}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={t('chat.invite.cta')}
        >
          <UserPlus color={theme.colors.primary} size={22} />
        </Pressable>
      </View>

      {keyStatus === 'awaiting_key' ? (
        <View
          style={[
            styles.keyBanner,
            {
              backgroundColor: theme.colors.surfaceElevated,
              borderBottomColor: theme.colors.border,
              padding: theme.spacing.sm,
              gap: theme.spacing.sm,
            },
          ]}
        >
          <KeyRound color={theme.colors.milestone} size={16} />
          <Text
            style={[
              theme.typography.caption,
              styles.flexOne,
              { color: theme.colors.textSecondary },
            ]}
          >
            {t('chat.keyAwaiting')}
          </Text>
        </View>
      ) : null}

      <KeyboardAvoidingView
        style={styles.flexOne}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {loading ? (
          <MessageListSkeleton accessibilityLabel={t('chat.loading')} />
        ) : (
          <FlatList
            data={messages}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            ItemSeparatorComponent={renderSeparator}
            contentContainerStyle={{
              padding: theme.spacing.md,
              flexGrow: 1,
            }}
            ListEmptyComponent={
              <View style={styles.center}>
                <Text
                  style={[
                    theme.typography.caption,
                    styles.centeredText,
                    { color: theme.colors.textSecondary },
                  ]}
                >
                  {t('chat.empty')}
                </Text>
              </View>
            }
          />
        )}

        {error ? (
          <Text
            style={[
              theme.typography.caption,
              {
                color: theme.colors.reset,
                paddingHorizontal: theme.spacing.md,
                paddingBottom: 4,
              },
            ]}
          >
            {error}
          </Text>
        ) : null}

        <View
          style={[
            styles.inputBar,
            {
              backgroundColor: theme.colors.surface,
              borderTopColor: theme.colors.border,
              padding: theme.spacing.sm,
              gap: theme.spacing.sm,
            },
          ]}
        >
          <TextInput
            value={draft}
            onChangeText={setDraft}
            editable={canSend}
            placeholder={t('chat.placeholder')}
            placeholderTextColor={theme.colors.textMuted}
            style={[
              theme.typography.body,
              styles.input,
              {
                color: theme.colors.textPrimary,
                backgroundColor: theme.colors.surfaceElevated,
                borderRadius: theme.radii.pill,
                paddingHorizontal: theme.spacing.md,
              },
            ]}
          />
          <Pressable
            onPress={handleSend}
            disabled={sending || !draft.trim() || !canSend}
            style={[
              styles.sendBtn,
              {
                backgroundColor: theme.colors.primary,
                borderRadius: theme.radii.pill,
                opacity: sending || !draft.trim() || !canSend ? 0.5 : 1,
              },
            ]}
          >
            <Send color={theme.colors.onPrimary} size={18} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>

      <InviteModal
        groupId={groupId}
        visible={inviteVisible}
        onClose={() => setInviteVisible(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flexOne: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  headerCenter: { flex: 1, gap: 4 },
  keyBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
  },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  centeredText: { textAlign: 'center' },
  separator: { height: 10 },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
  },
  input: { flex: 1, minHeight: 42 },
  sendBtn: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
