import React, { createContext, useContext } from 'react';

export interface HeaderAvatarValue {
  /** Renders the user's avatar at the given size (points). */
  render: (size: number) => React.ReactNode;
  accessibilityLabel: string;
}

const HeaderAvatarContext = createContext<HeaderAvatarValue | undefined>(
  undefined,
);

/**
 * Lets the app inject the user's avatar into `AppHeader` without `core/ui`
 * depending on any feature module.
 */
export const HeaderAvatarProvider = HeaderAvatarContext.Provider;

export function useHeaderAvatar(): HeaderAvatarValue | undefined {
  return useContext(HeaderAvatarContext);
}
