import { useCallback, useEffect, useRef, useState } from 'react';
import { container } from '@core/di/container';
import { FocusTag } from '@features/leaderboard/domain/entities/FocusTag';

export function useFocusTag() {
  const [tag, setTag] = useState<FocusTag | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<'load' | 'save' | null>(null);
  const busy = useRef(false);
  const request = useRef({ id: 0 });

  const load = useCallback(() => {
    const tracker = request.current;
    const id = ++tracker.id;
    return container.leaderboard.getFocusTag.execute().then(result => {
      if (id !== tracker.id) return;
      if (result.ok) setTag(result.data);
      else setError('load');
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    const tracker = request.current;
    void load();
    return () => {
      tracker.id++;
    };
  }, [load]);

  function reload() {
    setLoading(true);
    setError(null);
    return load();
  }

  async function select(value: FocusTag | null) {
    if (busy.current || value === tag) return;
    busy.current = true;
    setSaving(true);
    setError(null);
    try {
      const result = await container.leaderboard.setFocusTag.execute(value);
      if (result.ok) setTag(value);
      else setError('save');
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  return { tag, select, loading, saving, error, reload };
}
