import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { container } from '@core/di/container';
import type { ErrorCode } from '@core/errors/AppError';
import type {
  AccountLinkStatus,
  LinkProvider,
} from '@features/auth/domain/entities/AccountLink';
import type { HandleProfile } from '@features/profile/domain/entities/HandleChangePolicy';

const linkErrorKeys: Partial<Record<ErrorCode, string | null>> = {
  CONFLICT: 'profile.account.errors.conflict',
  NETWORK_ERROR: 'profile.account.errors.network',
  CANCELLED: null,
};

export function useAccountIdentity() {
  const [status, setStatus] = useState<AccountLinkStatus | null>(null);
  const [handleProfile, setHandleProfile] = useState<HandleProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [linkingProvider, setLinkingProvider] = useState<LinkProvider | null>(
    null,
  );
  const [loadError, setLoadError] = useState<string | null>(null);
  const [linkError, setLinkError] = useState<string | null>(null);
  const linking = useRef(false);
  const latestRefresh = useRef(0);
  const statusRevision = useRef(0);
  const handleRevision = useRef(0);

  const refresh = useCallback(async () => {
    const request = ++latestRefresh.current;
    const statusAtStart = statusRevision.current;
    const handleAtStart = handleRevision.current;
    setLoading(true);

    const [linkResult, handleResult] = await Promise.all([
      container.auth.getLinkStatus.execute(),
      // Assigns the random starter name if the member has none yet.
      container.profile.ensureHandle.execute(),
    ]);
    if (request !== latestRefresh.current) {
      return;
    }

    // A read started before a successful write can return the old value.
    const updateStatus = statusAtStart === statusRevision.current;
    const updateHandle = handleAtStart === handleRevision.current;
    if (updateStatus && linkResult.ok) {
      setStatus(linkResult.data);
    }
    if (updateHandle && handleResult.ok) {
      setHandleProfile(handleResult.data);
    }

    const failed =
      (updateStatus && !linkResult.ok) || (updateHandle && !handleResult.ok);
    setLoadError(failed ? 'profile.account.errors.load' : null);
    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void refresh();
      return () => {
        latestRefresh.current += 1;
      };
    }, [refresh]),
  );

  const link = async (provider: LinkProvider) => {
    if (linking.current) {
      return;
    }
    linking.current = true;
    setLinkingProvider(provider);
    setLinkError(null);

    try {
      const result = await container.auth.linkAccount.execute(provider);
      if (result.ok) {
        statusRevision.current += 1;
        setStatus(result.data);
      } else {
        const key = linkErrorKeys[result.error.code];
        setLinkError(key === undefined ? 'profile.account.errors.link' : key);
      }
    } finally {
      linking.current = false;
      setLinkingProvider(null);
    }
  };

  const onHandleChanged = useCallback((saved: HandleProfile) => {
    handleRevision.current += 1;
    setHandleProfile(saved);
  }, []);

  return {
    status,
    handle: handleProfile?.handle ?? null,
    handleProfile,
    loading,
    linkingProvider,
    error: linkError,
    loadError,
    link,
    refresh,
    onHandleChanged,
  };
}
