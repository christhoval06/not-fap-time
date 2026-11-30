import { useRef, useState } from 'react';
import { container } from '@core/di/container';
import { milestoneDay } from '../../domain/entities/FeedPayload';
import { useDraftPreview } from './useDraftPreview';
import { useFeedComposerOptions } from './useFeedComposerOptions';

export function useFeedComposer(
  initialSquad: string | undefined,
  onDone: () => void,
) {
  const options = useFeedComposerOptions();
  const { groups, streak } = options;
  const [selected, selectSquad] = useState(initialSquad);
  const [text, setText] = useState('');
  const [includeStreak, setIncludeStreak] = useState(true);
  const [includeMilestone, setIncludeMilestone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<'publishError' | 'keyUnavailable'>();
  const submitting = useRef(false);
  const preview = useDraftPreview(text, !busy);

  const squad = selected
    ? groups?.find(group => group.id === selected)
    : groups?.length === 1
    ? groups[0]
    : undefined;
  const milestone = streak?.checkedIn ? milestoneDay(streak.days) : undefined;
  const canSubmit =
    !!squad && !!text.trim() && (!includeStreak || !!streak) && !busy;

  function changeText(value: string) {
    // Keep the destination the user saw when drafting, even if memberships change.
    if (!selected && squad && value.trim()) selectSquad(squad.id);
    setText(value);
  }

  async function submit() {
    if (!squad || !canSubmit || submitting.current) return;
    submitting.current = true;
    setBusy(true);
    try {
      if (error === 'keyUnavailable') {
        await container.groups.syncKeys.execute(squad.id);
      }
      setError(undefined);
      await container.feed.publishPost(squad.id, {
        text,
        streakDay: includeStreak ? streak?.days : undefined,
        milestone:
          includeMilestone && milestone ? { days: milestone } : undefined,
        link: preview.preview,
      });
      setText('');
      onDone();
    } catch (failure) {
      const code = (failure as { code?: string } | null)?.code;
      setError(code === 'ENCRYPTION_ERROR' ? 'keyUnavailable' : 'publishError');
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  return {
    ...options,
    squad,
    selectSquad,
    text,
    changeText,
    preview,
    includeStreak,
    setIncludeStreak,
    milestone,
    includeMilestone,
    setIncludeMilestone,
    busy,
    canSubmit,
    error,
    submit,
  };
}
