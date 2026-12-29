'use client';

import { useCallback, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { rememberPlace } from '@/lib/places';

type Widen<T> = T extends number ? number : string;

/**
 * State that lives in the address bar, for filters, tabs, searches and page numbers.
 * Opening a row and pressing Back brings the same list back, and the address can be shared.
 */
export function useUrlState<V extends string | number>(name: string, start: V): [Widen<V>, (next: Widen<V>) => void] {
  type T = Widen<V>;
  const initial = start as unknown as T;
  const params = useSearchParams();
  const [value, setValue] = useState<T>(() => {
    const raw = params?.get(name);
    if (raw === null || raw === undefined) return initial;
    if (typeof initial !== 'number') return raw as T;
    const number = Number(raw);
    return (Number.isFinite(number) ? number : initial) as T;
  });

  const update = useCallback((resolved: T) => {
    setValue((previous) => {
      if (resolved !== previous) {
        // After this render: the address must not change while React is still working on the page
        queueMicrotask(() => {
          const url = new URL(window.location.href);
          if (resolved === initial || resolved === '') url.searchParams.delete(name);
          else url.searchParams.set(name, String(resolved));
          window.history.replaceState(window.history.state, '', url);
          rememberPlace();
        });
      }
      return resolved;
    });
  }, [name, initial]);

  return [value, update];
}

/**
 * The page tokens of a list that can only be read forwards. Kept for this browser tab, and used only when the
 * address says that we are past the first page.
 */
export function useCursorTrail(name: string, page: number): [(string | undefined)[], (trail: (string | undefined)[]) => void] {
  const key = `trail:${name}`;
  const [trail, setTrail] = useState<(string | undefined)[]>(() => {
    if (page <= 0 || typeof window === 'undefined') return [undefined];
    try {
      const saved = JSON.parse(sessionStorage.getItem(key) || '[]') as (string | null)[];
      return saved.length ? saved.map((item) => item ?? undefined) : [undefined];
    } catch {
      return [undefined];
    }
  });
  const update = useCallback((next: (string | undefined)[]) => {
    setTrail(next);
    try { sessionStorage.setItem(key, JSON.stringify(next)); } catch { /* private window */ }
  }, [key]);
  return [trail, update];
}
