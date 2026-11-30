import React from 'react';
import {
  Anchor,
  Bird,
  Compass,
  Flame,
  Moon,
  Mountain,
  Shield,
  Target,
  TreePine,
  Zap,
} from 'lucide-react-native';
import { useTheme } from '@core/theme';
import { AvatarCircle } from './AvatarCircle';

const ICONS = {
  shield: Shield,
  flame: Flame,
  mountain: Mountain,
  moon: Moon,
  zap: Zap,
  tree: TreePine,
  compass: Compass,
  anchor: Anchor,
  bird: Bird,
  target: Target,
} as const;

interface AvatarIconProps {
  id: keyof typeof ICONS;
  color: string;
  size: number;
}

export function AvatarIcon({
  id,
  color,
  size,
}: AvatarIconProps): React.JSX.Element {
  const Icon = ICONS[id];
  return <Icon color={color} size={size} />;
}

type AvatarTone = 'streak' | 'primary' | 'milestone' | 'reset' | 'neutral';

export function useAvatarToneColor(): (tone: AvatarTone) => string {
  const { theme } = useTheme();
  return tone =>
    tone === 'neutral' ? theme.colors.textSecondary : theme.colors[tone];
}

interface PresetAvatarViewProps {
  avatar: { iconId: keyof typeof ICONS; toneId: AvatarTone };
  size: number;
  accessibilityLabel?: string;
}

export function PresetAvatarView({
  avatar,
  size,
  accessibilityLabel,
}: PresetAvatarViewProps): React.JSX.Element {
  const toneColor = useAvatarToneColor();
  const color = toneColor(avatar.toneId);

  return (
    <AvatarCircle
      size={size}
      tint={color}
      accessibilityLabel={accessibilityLabel}
      icon={
        <AvatarIcon
          id={avatar.iconId}
          color={color}
          size={Math.round(size * 0.46)}
        />
      }
    />
  );
}
