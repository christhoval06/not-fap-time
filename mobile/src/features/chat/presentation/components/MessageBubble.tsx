import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { ChatMessage } from '@features/chat/domain/entities/ChatMessage';

interface MessageBubbleProps {
  message: ChatMessage;
}

export function MessageBubble({ message }: MessageBubbleProps): React.JSX.Element {
  const { theme } = useTheme();
  const { t } = useTranslation();

  const body = message.isEncryptedFallback
    ? t('chat.decryptFallback')
    : message.text;

  return (
    <View
      style={[
        styles.wrapper,
        { alignSelf: message.isMine ? 'flex-end' : 'flex-start' },
      ]}
    >
      {!message.isMine ? (
        <Text
          style={[
            theme.typography.micro,
            { color: theme.colors.textMuted, marginBottom: 4 },
          ]}
        >
          {message.senderHandle}
        </Text>
      ) : null}

      <View
        style={[
          styles.bubble,
          {
            backgroundColor: message.isMine
              ? theme.colors.primary
              : theme.colors.surface,
            borderColor: message.isMine ? 'transparent' : theme.colors.border,
            borderWidth: message.isMine ? 0 : 1,
            borderRadius: theme.radii.md,
            paddingHorizontal: theme.spacing.md,
            paddingVertical: theme.spacing.sm,
          },
        ]}
      >
        <Text
          style={[
            theme.typography.body,
            {
              color: message.isMine
                ? theme.colors.onPrimary
                : message.isEncryptedFallback
                  ? theme.colors.textMuted
                  : theme.colors.textPrimary,
              fontStyle: message.isEncryptedFallback ? 'italic' : 'normal',
            },
          ]}
        >
          {body}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { maxWidth: '82%' },
  bubble: {},
});
