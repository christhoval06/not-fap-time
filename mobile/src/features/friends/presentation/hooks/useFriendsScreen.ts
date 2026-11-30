import { useState } from 'react';
import { useFriendActions } from './useFriendActions';
import { useFriendsFeed } from './useFriendsFeed';

export function useFriendsScreen() {
  const [username, setUsername] = useState('');
  const feed = useFriendsFeed();
  const actions = useFriendActions(feed.refresh);

  return {
    feed,
    actions,
    username,
    changeUsername(value: string) {
      setUsername(value);
      actions.clearFeedback();
    },
    async sendRequest() {
      if (await actions.send(username)) setUsername('');
    },
  };
}
