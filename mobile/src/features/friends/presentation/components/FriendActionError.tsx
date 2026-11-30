import { Text } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@core/theme';
import type { useFriendActions } from '../hooks/useFriendActions';

type Feedback = NonNullable<ReturnType<typeof useFriendActions>['feedback']>;

function errorKey({ error, action }: Feedback) {
  switch (error) {
    case 'NOT_FOUND':
      return action === 'send' ? 'unknownUser' : 'staleRequest';
    case 'VALIDATION_ERROR':
      return action === 'send' ? 'invalidUsername' : 'action';
    case 'CONFLICT':
      return 'alreadyFriends';
    case 'RATE_LIMITED':
      return 'friendLimit';
    default:
      return 'action';
  }
}

export function FriendActionError({ feedback }: { feedback: Feedback }) {
  const { theme } = useTheme();
  const { t } = useTranslation();
  return (
    <Text
      accessibilityLiveRegion="polite"
      style={[theme.typography.caption, { color: theme.colors.reset }]}
    >
      {t(`friends.errors.${errorKey(feedback)}`)}
    </Text>
  );
}
