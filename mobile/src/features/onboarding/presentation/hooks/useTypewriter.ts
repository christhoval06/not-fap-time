import { useEffect, useState } from 'react';

const CHAR_INTERVAL_MS = 22;
const START_DELAY_MS = 250;

/**
 * Reveals `text` one character at a time while `active` is true. Mount a
 * fresh instance (e.g. via `key`) to restart. Shows the full text at once
 * when `instant` (reduced motion) is set.
 */
export function useTypewriter(
  text: string,
  active: boolean,
  instant: boolean,
): { visible: string; done: boolean } {
  const [count, setCount] = useState(0);
  const shown = instant ? text.length : active ? Math.min(count, text.length) : 0;
  const done = shown >= text.length;

  useEffect(() => {
    if (!active || instant || done) {
      return;
    }
    let interval: ReturnType<typeof setInterval> | undefined;
    const start = setTimeout(() => {
      interval = setInterval(() => setCount((prev) => prev + 1), CHAR_INTERVAL_MS);
    }, START_DELAY_MS);
    return () => {
      clearTimeout(start);
      clearInterval(interval);
    };
  }, [active, instant, done]);

  return { visible: text.slice(0, shown), done };
}
