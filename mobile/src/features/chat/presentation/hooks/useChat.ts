import { useCallback, useEffect, useRef, useState } from 'react';
import { container } from '@core/di/container';
import { hapticsService } from '@core/haptics/HapticsService';
import { ChatMessage } from '@features/chat/domain/entities/ChatMessage';

export type ChatKeyStatus = 'checking' | 'ready' | 'awaiting_key';

const AWAITING_RETRY_MS = 15_000;
const ERROR_RETRY_MS = 30_000;

interface UseChatState {
  messages: ChatMessage[];
  loading: boolean;
  sending: boolean;
  error: string | null;
  keyStatus: ChatKeyStatus;
  sendMessage: (text: string) => Promise<boolean>;
}

export function useChat(groupId: string): UseChatState {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [keyStatus, setKeyStatus] = useState<ChatKeyStatus>('checking');
  // Bumped when the group key arrives so already-received messages are decrypted again.
  const [decryptEpoch, setDecryptEpoch] = useState(0);
  const statusRef = useRef<ChatKeyStatus>('checking');

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const apply = (next: ChatKeyStatus) => {
      if (statusRef.current === 'awaiting_key' && next === 'ready') {
        setDecryptEpoch((e) => e + 1);
      }
      statusRef.current = next;
      setKeyStatus(next);
    };

    const sync = async () => {
      const result = await container.groups.syncKeys.execute(groupId);
      if (cancelled) {
        return;
      }
      if (result.ok) {
        apply(result.data);
        if (result.data === 'awaiting_key') {
          timer = setTimeout(sync, AWAITING_RETRY_MS);
        }
      } else {
        // Network trouble shouldn't block a device that already holds the key.
        if (statusRef.current === 'checking') {
          apply('ready');
        }
        timer = setTimeout(sync, ERROR_RETRY_MS);
      }
    };

    void sync();
    return () => {
      cancelled = true;
      if (timer) {
        clearTimeout(timer);
      }
    };
  }, [groupId]);

  useEffect(() => {
    const unsubscribe = container.chat.subscribeMessages.execute(
      groupId,
      (nextMessages) => {
        setMessages(nextMessages);
        setError(null);
        setLoading(false);
      },
      (errMessage) => {
        setError(errMessage);
        setLoading(false);
      },
    );

    return unsubscribe;
    // decryptEpoch is intentional: resubscribing re-decrypts messages once the key arrives.
    // oxlint-disable-next-line exhaustive-effect-dependencies
  }, [groupId, decryptEpoch]);

  const sendMessage = useCallback(
    async (text: string) => {
      setSending(true);
      const result = await container.chat.sendMessage.execute(groupId, text);
      setSending(false);
      if (!result.ok) {
        hapticsService.error();
        setError(result.error.message);
        return false;
      }
      hapticsService.tap();
      return true;
    },
    [groupId],
  );

  return { messages, loading, sending, error, keyStatus, sendMessage };
}
