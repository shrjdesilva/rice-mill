import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';

/**
 * Syncs a page's active tab with the `?tab=` URL query parameter so
 * sidebar module links (M01–M36) jump directly to the exact sub-module.
 */
export function useUrlTab<T extends string>(
  validTabs: readonly T[],
  defaultTab: T,
): [T, (nextTab: T) => void] {
  const [searchParams, setSearchParams] = useSearchParams();
  const raw = searchParams.get('tab');
  const activeTab: T = raw && (validTabs as readonly string[]).includes(raw)
    ? (raw as T)
    : defaultTab;

  const setTab = useCallback(
    (nextTab: T) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.set('tab', nextTab);
          return next;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  return [activeTab, setTab];
}
