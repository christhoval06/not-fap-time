import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { AppButton } from '@core/ui';
import { SosBreathingModal } from '@features/sos/presentation/components/SosBreathingModal';
import type { useCommunityScreen } from '../hooks/useCommunityScreen';
import { CreateGroupModal } from './CreateGroupModal';
import { JoinGroupModal } from './JoinGroupModal';

export function CommunityActions({
  page,
}: {
  page: ReturnType<typeof useCommunityScreen>;
}) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const { groups, modal, closeModal } = page;

  return (
    <>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: theme.spacing.sm,
        }}
      >
        <AppButton
          label={t('groups.createCta')}
          onPress={() => page.setModal('create')}
        />
        <AppButton
          label={t('groups.joinCta')}
          variant="secondary"
          onPress={() => page.setModal('join')}
        />
      </View>
      <CreateGroupModal
        visible={modal === 'create'}
        creating={groups.creating}
        onCreate={groups.createGroup}
        onClose={closeModal}
      />
      <JoinGroupModal
        visible={modal === 'join'}
        joining={groups.joining}
        failed={groups.joinFailed}
        onSubmit={code => void page.join(code)}
        onClose={closeModal}
      />
      <SosBreathingModal visible={modal === 'sos'} onClose={closeModal} />
    </>
  );
}
