import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { container } from '@core/di/container';
import { findPreviewUrl } from '../../domain/entities/PreviewUrl';
import type { LinkPreview } from '../../domain/entities/FeedPayload';

const PREVIEW_DELAY_MS = 450;

export function useDraftPreview(text: string, enabled: boolean) {
  const url = findPreviewUrl(text);
  const [removed, setRemoved] = useState<string>();
  const candidate = url === removed ? undefined : url;
  const [result, setResult] = useState<{
    url: string;
    preview?: LinkPreview;
  }>();

  useFocusEffect(
    useCallback(() => {
      if (!candidate || !enabled) return;
      const controller = new AbortController();
      const timer = setTimeout(() => {
        void container.feed
          .preview(candidate, controller.signal)
          .then(preview => {
            if (!controller.signal.aborted)
              setResult({ url: candidate, preview });
          })
          .catch(() => {
            if (!controller.signal.aborted) setResult({ url: candidate });
          });
      }, PREVIEW_DELAY_MS);
      return () => {
        clearTimeout(timer);
        controller.abort();
      };
    }, [candidate, enabled]),
  );

  return {
    preview:
      candidate && result?.url === candidate ? result.preview : undefined,
    loading: !!candidate && result?.url !== candidate,
    remove: () => setRemoved(candidate),
  };
}
