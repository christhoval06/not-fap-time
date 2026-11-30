import { useEnsureHandle } from '../hooks/useEnsureHandle';

/** Renders nothing; assigns the starter username once the app is open. */
export function HandleBootstrap(): null {
  useEnsureHandle();
  return null;
}
