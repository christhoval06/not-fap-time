import React from 'react';
import { Brain, Flame, Scale, Shield, Unlink } from 'lucide-react-native';
import { MilestoneId } from '@features/profile/domain/entities/Milestone';

const ICONS = {
  spark: Flame,
  balance: Scale,
  severed: Unlink,
  vanguard: Shield,
  rebirth: Brain,
} as const;

interface MilestoneIconProps {
  id: MilestoneId;
  color: string;
  size?: number;
}

export function MilestoneIcon({
  id,
  color,
  size = 18,
}: MilestoneIconProps): React.JSX.Element {
  const Icon = ICONS[id];
  return <Icon color={color} size={size} />;
}
