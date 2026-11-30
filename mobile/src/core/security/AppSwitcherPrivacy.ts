import { NativeModules } from 'react-native';

interface AppSwitcherPrivacyModule {
  setEnabled(enabled: boolean): void;
  setAppearance(
    title: string,
    status: string,
    message: string,
    background: string,
    accent: string,
    primaryText: string,
    secondaryText: string,
  ): void;
}

const nativePrivacy = NativeModules.AppSwitcherPrivacy as
  | AppSwitcherPrivacyModule
  | undefined;

export const appSwitcherPrivacy: AppSwitcherPrivacyModule = {
  setEnabled(enabled) {
    nativePrivacy?.setEnabled(enabled);
  },
  setAppearance(...args) {
    nativePrivacy?.setAppearance?.(...args);
  },
};
