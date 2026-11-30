import React from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { AppButton, SkeletonGroup, SkeletonText, SurfaceCard } from '@core/ui';
import type { useAccountIdentity } from '../hooks/useAccountIdentity';
import { useHandleChangeAllowance } from '../hooks/useHandleChangeAllowance';
import { AccountLinkCard } from './AccountLinkCard';
import { UsernameCard } from './UsernameCard';

interface AccountIdentitySectionProps {
  account: ReturnType<typeof useAccountIdentity>;
  onEditUsername: () => void;
}

export function AccountIdentitySection({
  account,
  onEditUsername,
}: AccountIdentitySectionProps): React.JSX.Element | null {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const { status, loading, loadError } = account;
  const allowance = useHandleChangeAllowance(account.handleProfile);

  if (!status && loading) {
    return (
      <SurfaceCard>
        <SkeletonGroup accessibilityLabel={t('profile.account.loading')}>
          <SkeletonText lines={2} />
        </SkeletonGroup>
      </SurfaceCard>
    );
  }

  if (!loadError && !status?.isLinked && !status?.availableProviders.length) {
    return null;
  }

  return (
    <View style={{ gap: theme.spacing.md }}>
      {status?.isLinked ? (
        <UsernameCard
          handle={account.handle}
          linkedProviders={status.linkedProviders}
          limitNote={allowance.note}
          canChange={allowance.canChange}
          onEdit={onEditUsername}
        />
      ) : status?.availableProviders.length ? (
        <AccountLinkCard
          availableProviders={status.availableProviders}
          linkingProvider={account.linkingProvider}
          error={account.error}
          onLink={provider => void account.link(provider)}
        />
      ) : null}
      {loadError && (
        <SurfaceCard style={{ gap: theme.spacing.sm }}>
          <Text
            accessibilityRole="alert"
            style={[theme.typography.caption, { color: theme.colors.reset }]}
          >
            {t(loadError)}
          </Text>
          <AppButton
            label={t('profile.retry')}
            variant="secondary"
            disabled={loading}
            onPress={() => void account.refresh()}
          />
        </SurfaceCard>
      )}
    </View>
  );
}
