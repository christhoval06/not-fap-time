import React from 'react';
import { useTranslation } from 'react-i18next';
import { AppButton } from '@core/ui';
import { ChallengeWithProgress } from '../../domain/entities/ChallengeWithProgress';

interface ChallengeActionsProps {
  challenge: ChallengeWithProgress;
  busy: boolean;
  onJoin: () => void;
  onLeave: () => void;
  onMarkDone: () => void;
}

export function ChallengeActions({
  challenge,
  busy,
  onJoin,
  onLeave,
  onMarkDone,
}: ChallengeActionsProps): React.JSX.Element {
  const { t } = useTranslation();
  const completed = challenge.participation === 'completed';
  const joined = challenge.participation === 'active';
  return (
    <>
      {challenge.type === 'daily' && (joined || challenge.doneToday) ? (
        <AppButton
          label={t(
            challenge.doneToday
              ? 'challenges.doneToday'
              : 'challenges.markDone',
          )}
          onPress={onMarkDone}
          busy={busy}
          disabled={busy || challenge.doneToday}
        />
      ) : null}
      {!completed && (
        <AppButton
          label={t(joined ? 'challenges.leave' : 'challenges.join')}
          onPress={joined ? onLeave : onJoin}
          variant={joined ? 'secondary' : 'primary'}
          busy={busy}
          disabled={busy}
        />
      )}
    </>
  );
}
