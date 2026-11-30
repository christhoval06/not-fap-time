import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import {
  getHandleChangeAllowance,
  HANDLE_CHANGE_COOLDOWN_DAYS,
  HandleProfile,
  MAX_HANDLE_CHANGES,
} from '@features/profile/domain/entities/HandleChangePolicy';

/** Whether the username can be changed now, and the line that explains it. */
export function useHandleChangeAllowance(profile: HandleProfile | null) {
  const { t, i18n } = useTranslation();

  return useMemo(() => {
    if (!profile) {
      return { canChange: false, note: null };
    }
    const allowance = getHandleChangeAllowance(profile);
    switch (allowance.kind) {
      case 'limitReached':
        return {
          canChange: false,
          note: t('profile.username.limit.reached', { max: MAX_HANDLE_CHANGES }),
        };
      case 'coolingDown':
        return {
          canChange: false,
          note: t('profile.username.limit.coolingDown', {
            date: allowance.availableAt.toLocaleDateString(i18n.language, {
              month: 'long',
              day: 'numeric',
            }),
            count: allowance.remaining,
          }),
        };
      case 'allowed':
        return {
          canChange: true,
          note: t('profile.username.limit.remaining', {
            count: allowance.remaining,
            days: HANDLE_CHANGE_COOLDOWN_DAYS,
          }),
        };
    }
  }, [profile, t, i18n.language]);
}
