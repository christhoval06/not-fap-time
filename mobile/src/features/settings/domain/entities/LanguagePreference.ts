export const SYSTEM_LANGUAGE = 'system';

export type LanguagePreference<LanguageCode extends string> =
  | typeof SYSTEM_LANGUAGE
  | LanguageCode;
