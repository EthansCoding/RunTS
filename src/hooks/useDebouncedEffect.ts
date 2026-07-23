// useDebouncedEffect — runs `effect` after `delay` ms of no changes to `deps`.
// Used for the live auto-run feature.

import { useEffect, useRef } from 'react';

export function useDebouncedEffect(
  effect: () => void | (() => void),
  deps: ReadonlyArray<unknown>,
  delay: number,
): void {
  const cleanupRef = useRef<(() => void) | void>(undefined);

  useEffect(() => {
    const handle = window.setTimeout(() => {
      // Run prior cleanup before next effect
      if (typeof cleanupRef.current === 'function') {
        cleanupRef.current();
        cleanupRef.current = undefined;
      }
      const result = effect();
      if (typeof result === 'function') cleanupRef.current = result;
    }, delay);

    return () => {
      window.clearTimeout(handle);
      if (typeof cleanupRef.current === 'function') {
        cleanupRef.current();
        cleanupRef.current = undefined;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, delay]);
}
