import { useCallback, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { Result } from '@core/errors/AppError';

export function useFocusedResource<T, ErrorKind extends string>(
  load: () => Promise<Result<T, { kind: ErrorKind }>>,
  enabled = true,
) {
  const [result, setResult] = useState<{
    load: typeof load;
    value: Result<T, { kind: ErrorKind }>;
  }>();
  const [refreshing, setRefreshing] = useState(false);
  const sequence = useRef(0);

  const refresh = useCallback(async () => {
    if (!enabled) return;
    const id = ++sequence.current;
    setRefreshing(true);
    const value = await load();
    if (id === sequence.current) {
      setResult({ load, value });
      setRefreshing(false);
    }
  }, [enabled, load]);

  useFocusEffect(
    useCallback(() => {
      void refresh();
      const listener = AppState.addEventListener('change', state => {
        if (state === 'active') void refresh();
      });
      return () => {
        sequence.current++;
        listener.remove();
      };
    }, [refresh]),
  );

  const value = enabled && result?.load === load ? result.value : undefined;
  return {
    data: value?.ok ? value.data : undefined,
    error: value && !value.ok ? value.error.kind : undefined,
    loading: enabled && !value,
    refreshing: enabled && refreshing,
    refresh,
  };
}
