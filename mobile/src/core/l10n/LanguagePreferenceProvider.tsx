import React, { createContext, useContext } from 'react';
import {
  LanguagePreferenceUseCases,
  useAppLanguagePreference,
} from './useAppLanguagePreference';

type LanguagePreferenceState = NonNullable<
  ReturnType<typeof useAppLanguagePreference>
>;

const LanguagePreferenceContext = createContext<LanguagePreferenceState | null>(
  null,
);

interface LanguagePreferenceProviderProps extends LanguagePreferenceUseCases {
  children: React.ReactNode;
}

export function LanguagePreferenceProvider({
  children,
  ...useCases
}: LanguagePreferenceProviderProps): React.JSX.Element | null {
  const state = useAppLanguagePreference(useCases);

  if (!state) {
    return null;
  }

  return (
    <LanguagePreferenceContext.Provider value={state}>
      {children}
    </LanguagePreferenceContext.Provider>
  );
}

export function useLanguagePreference(): LanguagePreferenceState {
  const state = useContext(LanguagePreferenceContext);
  if (!state) {
    throw new Error(
      'useLanguagePreference requires a LanguagePreferenceProvider',
    );
  }
  return state;
}
