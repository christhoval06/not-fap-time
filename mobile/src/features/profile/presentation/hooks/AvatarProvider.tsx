import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { featureFlags } from '@configs/features';
import { container } from '@core/di/container';
import {
  Avatar,
  DEFAULT_AVATAR,
  visibleAvatar,
} from '@features/profile/domain/entities/Avatar';

interface AvatarContextValue {
  avatar: Avatar;
  /** Call after a successful save so every screen (incl. the app bar) updates. */
  setAvatar: (avatar: Avatar) => void;
}

const AvatarContext = createContext<AvatarContextValue | undefined>(undefined);

/** Loads the saved avatar once and shares it app-wide. */
export function AvatarProvider({
  children,
}: {
  children: React.ReactNode;
}): React.JSX.Element {
  const [avatar, setAvatar] = useState<Avatar>(DEFAULT_AVATAR);

  useEffect(() => {
    let active = true;
    void container.profile.getAvatar.execute().then(result => {
      if (active && result.ok) {
        setAvatar(visibleAvatar(result.data, featureFlags.avatarPhotos));
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const value = useMemo(() => ({ avatar, setAvatar }), [avatar]);
  return (
    <AvatarContext.Provider value={value}>{children}</AvatarContext.Provider>
  );
}

export function useCurrentAvatar(): AvatarContextValue {
  const ctx = useContext(AvatarContext);
  if (!ctx) {
    throw new Error('useCurrentAvatar must be used inside an AvatarProvider');
  }
  return ctx;
}
