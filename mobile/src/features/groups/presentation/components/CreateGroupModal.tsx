import React, { useState } from 'react';
import { Modal, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { AppButton, AppTextField, SurfaceCard } from '@core/ui';
import { SquadFeedback } from './SquadStateCard';

interface Props {
  visible: boolean;
  creating: boolean;
  onCreate: (name: string) => Promise<boolean>;
  onClose: () => void;
}

export function CreateGroupModal({
  visible,
  creating,
  onCreate,
  onClose,
}: Props) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [failed, setFailed] = useState(false);

  function close() {
    setName('');
    setFailed(false);
    onClose();
  }

  async function submit() {
    setFailed(false);
    if (await onCreate(name)) close();
    else setFailed(true);
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={close}
    >
      <View
        style={{
          flex: 1,
          justifyContent: 'center',
          padding: theme.spacing.lg,
          backgroundColor: `${theme.colors.background}E6`,
        }}
      >
        <SurfaceCard elevated style={{ gap: theme.spacing.md }}>
          <Text
            style={[theme.typography.h2, { color: theme.colors.textPrimary }]}
          >
            {t('groups.createTitle')}
          </Text>
          <AppTextField
            value={name}
            onChangeText={setName}
            placeholder={t('groups.namePlaceholder')}
            accessibilityLabel={t('groups.namePlaceholder')}
          />
          {failed ? <SquadFeedback error="unavailable" /> : null}
          <AppButton
            label={t('groups.createConfirm')}
            disabled={creating || !name.trim()}
            onPress={() => void submit()}
          />
          <AppButton
            label={t('streak.cancel')}
            disabled={creating}
            variant="secondary"
            onPress={close}
          />
        </SurfaceCard>
      </View>
    </Modal>
  );
}
