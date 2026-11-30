import React from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { ExternalLink, Link, X } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import { IconButton, Skeleton, SurfaceCard } from '@core/ui';
import type { LinkPreview } from '../../domain/entities/FeedPayload';
import { isPreviewImage } from '../../domain/entities/PreviewImage';
import { publicHttpsHost } from '../../domain/entities/PreviewUrl';

export function FeedLinkCard({
  link,
  onOpen,
}: {
  link: LinkPreview;
  onOpen?: (url: string) => void;
}) {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const domain = publicHttpsHost(link.url);
  if (!domain) return null;

  const Icon = onOpen ? ExternalLink : Link;
  const card = (
    <SurfaceCard elevated style={{ gap: theme.spacing.sm }}>
      {isPreviewImage(link.image) ? (
        <Image
          source={{ uri: link.image }}
          style={{
            width: '100%',
            aspectRatio: 16 / 9,
            borderRadius: theme.radii.md,
          }}
          resizeMode="cover"
          accessible={false}
        />
      ) : null}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.spacing.sm,
        }}
      >
        <Icon color={theme.colors.primary} size={theme.spacing.md} />
        <Text
          numberOfLines={1}
          style={[
            theme.typography.caption,
            { flex: 1, color: theme.colors.textSecondary },
          ]}
        >
          {link.siteName
            ? t('feed.linkMeta', { site: link.siteName, domain })
            : domain}
        </Text>
      </View>
      {link.title ? (
        <Text
          style={[
            theme.typography.bodyStrong,
            { color: theme.colors.textPrimary },
          ]}
        >
          {link.title}
        </Text>
      ) : null}
      {link.description ? (
        <Text
          style={[
            theme.typography.caption,
            { color: theme.colors.textSecondary },
          ]}
        >
          {link.description}
        </Text>
      ) : null}
    </SurfaceCard>
  );
  return onOpen ? (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={t('feed.openDomain', { domain })}
      onPress={() => onOpen(link.url)}
    >
      {card}
    </Pressable>
  ) : (
    card
  );
}

export function DraftLinkPreview({
  link,
  loading,
  onRemove,
}: {
  link?: LinkPreview;
  loading: boolean;
  onRemove?: () => void;
}) {
  const { t } = useTranslation();
  const { theme } = useTheme();
  if (!link && !loading) return null;
  return (
    <SurfaceCard style={{ gap: theme.spacing.sm }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: theme.spacing.sm,
        }}
      >
        <Text
          accessibilityLiveRegion="polite"
          style={[
            theme.typography.bodyStrong,
            { color: theme.colors.textPrimary, flexShrink: 1 },
          ]}
        >
          {t(loading ? 'feed.previewLoading' : 'feed.preview')}
        </Text>
        {onRemove ? (
          <IconButton
            accessibilityLabel={t('feed.removePreview')}
            onPress={onRemove}
            icon={
              <X color={theme.colors.textSecondary} size={theme.spacing.md} />
            }
            bordered={false}
          />
        ) : null}
      </View>
      {link ? (
        <FeedLinkCard link={link} />
      ) : (
        <Skeleton height={theme.spacing.md} />
      )}
    </SurfaceCard>
  );
}
