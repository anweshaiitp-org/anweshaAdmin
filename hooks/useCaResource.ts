import { useCallback, useEffect, useState } from 'react';

interface ResourceState<T> {
  data: T;
  error: string;
  loadedKey: string | null;
}

/**
 * Loads `fetcher()` whenever `key` changes (or `reload()` is called). State is only set from the
 * async callbacks, so changing a filter shows the loading state until the matching data arrives.
 */
export function useCaResource<T>(key: string, fetcher: () => Promise<T>, initial: T) {
  const [tick, setTick] = useState(0);
  const [state, setState] = useState<ResourceState<T>>({ data: initial, error: '', loadedKey: null });
  const requestKey = `${key}#${tick}`;

  useEffect(() => {
    let active = true;
    fetcher().then(
      (data) => active && setState({ data, error: '', loadedKey: requestKey }),
      (err: unknown) =>
        active &&
        setState((s) => ({ ...s, error: err instanceof Error ? err.message : 'Request failed', loadedKey: requestKey }))
    );
    return () => {
      active = false;
    };
    // `fetcher` is recreated every render; `requestKey` captures everything it depends on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestKey]);

  const reload = useCallback(() => setTick((t) => t + 1), []);

  return { data: state.data, error: state.error, loading: state.loadedKey !== requestKey, reload };
}
