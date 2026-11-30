import { useCallback, useState } from 'react';
import { container } from '@core/di/container';
import { GroupInvite } from '@features/groups/domain/entities/GroupInvite';

interface UseGroupInviteState {
  invite: GroupInvite | null;
  generating: boolean;
  failed: boolean;
  generate: () => Promise<void>;
  reset: () => void;
}

export function useGroupInvite(groupId: string): UseGroupInviteState {
  const [invite, setInvite] = useState<GroupInvite | null>(null);
  const [generating, setGenerating] = useState(false);
  const [failed, setFailed] = useState(false);

  const generate = useCallback(async () => {
    setGenerating(true);
    setFailed(false);
    const result = await container.groups.createInvite.execute(groupId);
    setGenerating(false);
    if (result.ok) {
      setInvite(result.data);
    } else {
      setFailed(true);
    }
  }, [groupId]);

  const reset = useCallback(() => {
    setInvite(null);
    setFailed(false);
  }, []);

  return { invite, generating, failed, generate, reset };
}
