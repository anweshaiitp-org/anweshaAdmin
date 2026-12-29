import { useCallback, useState } from 'react';

const kept = new Map<string, unknown>();

/**
 * State that is still there after opening another page and coming back. It lives in the memory of this tab only:
 * nothing is written to the disk, and a reload clears it. For half-written forms.
 */
export function useKeptState<T>(name: string, start: T): [T, (next: T | ((previous: T) => T)) => void] {
  const [value, setValue] = useState<T>(() => (kept.has(name) ? (kept.get(name) as T) : start));
  const update = useCallback((next: T | ((previous: T) => T)) => {
    setValue((previous) => {
      const resolved = typeof next === 'function' ? (next as (previous: T) => T)(previous) : next;
      kept.set(name, resolved);
      return resolved;
    });
  }, [name]);
  return [value, update];
}

/** On sign out. */
export const forgetKeptState = () => kept.clear();
