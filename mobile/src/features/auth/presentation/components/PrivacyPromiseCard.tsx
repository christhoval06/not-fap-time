import React from 'react';
import { EyeOff, LockKeyhole, VenetianMask } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { SettingsGroup, SettingsRow } from '@core/ui';

/** What signing in with Apple or Google does and does not reveal. */
export function PrivacyPromiseCard(): React.JSX.Element {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const color = theme.colors.streak;

  return (
    <SettingsGroup title={t('auth.signIn.privacyTitle')}>
      <SettingsRow
        icon={<VenetianMask color={color} size={18} />}
        title={t('auth.signIn.anonymousTitle')}
        subtitle={t('auth.signIn.anonymousDesc')}
      />
      <SettingsRow
        icon={<LockKeyhole color={color} size={18} />}
        title={t('auth.signIn.encryptedTitle')}
        subtitle={t('auth.signIn.encryptedDesc')}
      />
      <SettingsRow
        icon={<EyeOff color={color} size={18} />}
        title={t('auth.signIn.lockTitle')}
        subtitle={t('auth.signIn.lockDesc')}
      />
    </SettingsGroup>
  );
}
