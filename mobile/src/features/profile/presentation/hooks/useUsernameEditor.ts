import { useEffect, useRef, useState } from 'react';
import { container } from '@core/di/container';
import type { ErrorCode } from '@core/errors/AppError';
import type { HandleCheck } from '@features/profile/domain/entities/Handle';
import type { HandleProfile } from '@features/profile/domain/entities/HandleChangePolicy';

const CHECK_DELAY_MS = 400;
const saveErrorKeys: Partial<Record<ErrorCode, string>> = {
  CONFLICT: 'profile.username.errors.conflict',
  UNAUTHORIZED: 'profile.username.errors.unlinked',
  VALIDATION_ERROR: 'profile.username.errors.invalid',
  NETWORK_ERROR: 'profile.username.errors.network',
  RATE_LIMITED: 'profile.username.errors.limit',
};

type UsernameCheck = HandleCheck | { kind: 'error' };

export function useUsernameEditor(
  handle: string | null,
  onHandleChanged: (profile: HandleProfile) => void,
) {
  const [visible, setVisible] = useState(false);
  const [draft, setDraft] = useState({ value: '', revision: 0 });
  const [check, setCheck] = useState<UsernameCheck | null>(null);
  const [checking, setChecking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const revision = useRef(0);
  const savePending = useRef(false);

  const setValue = (value: string) => {
    if (savePending.current) {
      return;
    }
    setDraft({ value, revision: ++revision.current });
    setCheck(null);
    setChecking(value.length > 0);
    setSaveError(null);
  };

  const open = () => {
    setValue(handle ?? '');
    setVisible(true);
  };

  const close = () => {
    if (!savePending.current) {
      revision.current += 1;
      setVisible(false);
    }
  };

  useEffect(() => {
    if (!visible || !draft.value) {
      return;
    }
    let active = true;
    const timer = setTimeout(async () => {
      const result = await container.profile.checkHandle.execute(draft.value);
      if (active && draft.revision === revision.current) {
        setCheck(result.ok ? result.data : { kind: 'error' });
        setChecking(false);
      }
    }, CHECK_DELAY_MS);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [draft, visible]);

  const canSave = visible && !saving && check?.kind === 'available';

  const save = async () => {
    if (
      !canSave ||
      savePending.current ||
      draft.revision !== revision.current
    ) {
      return;
    }
    savePending.current = true;
    setSaving(true);
    setSaveError(null);

    try {
      const result = await container.profile.changeHandle.execute(draft.value);
      if (result.ok) {
        revision.current += 1;
        onHandleChanged(result.data);
        setVisible(false);
        void container.leaderboard.syncMyEntry.execute();
      } else {
        const { code } = result.error;
        if (
          code === 'CONFLICT' ||
          code === 'UNAUTHORIZED' ||
          code === 'VALIDATION_ERROR' ||
          code === 'RATE_LIMITED'
        ) {
          revision.current += 1;
          setCheck(null);
        }
        setSaveError(saveErrorKeys[code] ?? 'profile.username.errors.save');
      }
    } finally {
      savePending.current = false;
      setSaving(false);
    }
  };

  return {
    visible,
    open,
    close,
    value: draft.value,
    setValue,
    check,
    checking,
    saving,
    saveError,
    canSave,
    save,
  };
}

export type UsernameEditor = ReturnType<typeof useUsernameEditor>;
