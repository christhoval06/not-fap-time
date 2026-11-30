import { useRef, useState } from 'react';
import { container } from '@core/di/container';
import { ErrorCode, Result } from '@core/errors/AppError';
import { SendFriendRequestOutcome } from '../../domain/usecases/SendFriendRequestUseCase';

type RequestAction = 'send' | 'accept' | 'decline' | 'cancel' | 'remove';
type Feedback = { action: RequestAction; key: string; error: ErrorCode };

export function useFriendActions(refresh: () => Promise<void>) {
  const [busy, setBusy] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [outcome, setOutcome] = useState<
    SendFriendRequestOutcome['status'] | null
  >(null);
  const [knownHandles, setKnownHandles] = useState<Record<string, string>>({});
  const busyRef = useRef(false);

  function clearFeedback() {
    setFeedback(null);
    setOutcome(null);
  }

  async function run<T>(
    action: RequestAction,
    key: string,
    operation: () => Promise<Result<T>>,
  ) {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(key);
    clearFeedback();
    try {
      const result = await operation();
      if (!result.ok) {
        setFeedback({ action, key, error: result.error.code });
        if (action === 'accept' && result.error.code === 'NOT_FOUND') {
          await refresh();
        }
        return;
      }
      await refresh();
      return result;
    } finally {
      busyRef.current = false;
      setBusy(null);
    }
  }

  return {
    busy,
    feedback,
    outcome,
    clearFeedback,
    knownHandles,
    async send(username: string) {
      const result = await run('send', 'send', () =>
        container.friends.send.execute(username),
      );
      if (result) {
        setOutcome(result.data.status);
        setKnownHandles(names => ({
          ...names,
          [result.data.uid]: username.trim(),
        }));
      }
      return Boolean(result);
    },
    async accept(uid: string, id: string, handle?: string) {
      const result = await run('accept', id, () =>
        container.friends.accept.execute(uid),
      );
      if (result && handle) {
        setKnownHandles(names => ({ ...names, [uid]: handle }));
      }
    },
    decline: (id: string) =>
      run('decline', id, () => container.friends.declineOrCancel.execute(id)),
    cancel: (id: string) =>
      run('cancel', id, () => container.friends.declineOrCancel.execute(id)),
    remove: (uid: string) =>
      run('remove', uid, () => container.friends.remove.execute(uid)),
  };
}
