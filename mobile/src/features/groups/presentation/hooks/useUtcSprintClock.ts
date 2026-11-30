import { useCallback, useState } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

const DAY_MS = 86_400_000;

export function useUtcSprintClock() {
  const [now, setNow] = useState(Date.now);
  useFocusEffect(
    useCallback(() => {
      let timer: ReturnType<typeof setTimeout>;
      function update() {
        clearTimeout(timer);
        const current = Date.now();
        setNow(current);
        timer = setTimeout(update, DAY_MS - (current % DAY_MS));
      }
      update();
      const listener = AppState.addEventListener('change', state => {
        if (state === 'active') update();
      });
      return () => {
        clearTimeout(timer);
        listener.remove();
      };
    }, []),
  );
  return now;
}
