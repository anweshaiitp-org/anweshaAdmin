import { useCallback, useEffect, useState } from 'react';
import { errorMessage } from '@/lib/festFormat';

interface ResourceState<T> {
  data: T | null;
  error: string;
  loading: boolean;
}

export function useFestResource<T>(load: () => Promise<T>, enabled = true, fallbackError = 'Failed to load data') {
  const [state, setState] = useState<ResourceState<T>>({ data: null, error: '', loading: enabled });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    load()
      .then((data) => {
        if (active) setState({ data, error: '', loading: false });
      })
      .catch((error: unknown) => {
        if (active) setState((prev) => ({ data: prev.data, error: errorMessage(error, fallbackError), loading: false }));
      });
    return () => {
      active = false;
    };
  }, [load, enabled, version, fallbackError]);

  const reload = useCallback(() => {
    setState((prev) => ({ ...prev, loading: true, error: '' }));
    setVersion((value) => value + 1);
  }, []);

  const setData = useCallback((update: (prev: T | null) => T | null) => {
    setState((prev) => ({ ...prev, data: update(prev.data) }));
  }, []);

  const loading = state.loading || (enabled && state.data === null && !state.error);

  return { data: state.data, error: state.error, loading, reload, setData };
}
