import React from 'react';
import { Check, Languages } from 'lucide-react-native';
import { useTheme } from '@core/theme';
import { SettingsGroup, SettingsRow } from '@core/ui';
import { SYSTEM_LANGUAGE } from '../../domain/entities/LanguagePreference';
import { useLanguageSetting } from '../hooks/useLanguageSetting';

export function LanguageSettingsGroup(): React.JSX.Element {
  const { theme } = useTheme();
  const { title, error, options, preference, saving, selectLanguage } =
    useLanguageSetting();

  return (
    <SettingsGroup title={title} footer={error}>
      {options.map(option => {
        const selected = option.id === preference;
        return (
          <SettingsRow
            key={option.id}
            title={option.title}
            subtitle={option.subtitle}
            icon={
              option.id === SYSTEM_LANGUAGE ? (
                <Languages
                  color={theme.colors.textSecondary}
                  size={theme.spacing.lg}
                />
              ) : undefined
            }
            accessibilityRole="radio"
            selected={selected}
            disabled={saving}
            onPress={() => void selectLanguage(option.id)}
            trailing={
              selected ? (
                <Check color={theme.colors.primary} size={theme.spacing.lg} />
              ) : undefined
            }
            showChevron={false}
          />
        );
      })}
    </SettingsGroup>
  );
}
