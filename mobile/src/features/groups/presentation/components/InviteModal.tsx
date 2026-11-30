import React from 'react';
import { Modal, Share, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { hapticsService } from '@core/haptics/HapticsService';
import { useTheme } from '@core/theme';
import {
  AppButton,
  Skeleton,
  SkeletonGroup,
  SkeletonText,
  SurfaceCard,
} from '@core/ui';
import { formatInviteCode } from '@features/groups/domain/entities/GroupInvite';
import { useGroupInvite } from '../hooks/useGroupInvite';

interface InviteModalProps {
  groupId: string;
  visible: boolean;
  onClose: () => void;
}

export function InviteModal({
  groupId,
  visible,
  onClose,
}: InviteModalProps): React.JSX.Element {
  const { theme } = useTheme();
  const { t, i18n } = useTranslation();
  const { invite, generating, failed, generate, reset } =
    useGroupInvite(groupId);

  const close = () => {
    reset();
    onClose();
  };

  const code = invite ? formatInviteCode(invite.code) : '';

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={close}
      onShow={() => {
        if (!invite && !generating) {
          void generate();
        }
      }}
    >
      <View
        style={[
          styles.backdrop,
          {
            backgroundColor: `${theme.colors.background}E6`,
            padding: theme.spacing.lg,
          },
        ]}
      >
        <SurfaceCard elevated style={{ gap: theme.spacing.md }}>
          <Text
            style={[theme.typography.h2, { color: theme.colors.textPrimary }]}
          >
            {t('chat.invite.title')}
          </Text>

          {generating ? (
            <SkeletonGroup
              accessibilityLabel={t('chat.invite.generating')}
              style={{ gap: theme.spacing.sm }}
            >
              <Skeleton height={theme.spacing.xxl} radius="md" />
              <SkeletonText lines={1} />
            </SkeletonGroup>
          ) : failed ? (
            <Text
              style={[theme.typography.body, { color: theme.colors.reset }]}
            >
              {t('chat.invite.error')}
            </Text>
          ) : invite ? (
            <>
              <Text
                selectable
                accessibilityLabel={invite.code.split('').join(' ')}
                style={[
                  theme.typography.h1,
                  styles.code,
                  {
                    color: theme.colors.primary,
                    letterSpacing: theme.spacing.xs,
                  },
                ]}
              >
                {code}
              </Text>
              <Text
                style={[
                  theme.typography.caption,
                  { color: theme.colors.textSecondary },
                ]}
              >
                {t('chat.invite.body', {
                  date: invite.expiresAt.toLocaleString(i18n.language),
                })}
              </Text>
              <AppButton
                label={t('chat.invite.share')}
                onPress={() => {
                  hapticsService.tap();
                  void Share.share({
                    message: t('chat.invite.shareMessage', { code }),
                  });
                }}
              />
            </>
          ) : null}

          <AppButton
            label={t('chat.invite.close')}
            variant="secondary"
            onPress={close}
          />
        </SurfaceCard>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'center' },
  code: { textAlign: 'center' },
});
