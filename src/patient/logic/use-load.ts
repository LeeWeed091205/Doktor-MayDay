import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

export type LoadState<T> = { kind: 'loading' } | { kind: 'ready'; data: T } | { kind: 'error'; error: unknown };

/**
 * Reads `load` each time the screen comes into focus (the storage links of photos live about 15 minutes, and the doctor
 * may have changed something meanwhile). A reload keeps the data on screen until the new answer comes; `reload` starts
 * again from the spinner, for "Thử lại". `load` must be stable (wrap it in useCallback).
 */
export function useLoad<T>(load: () => Promise<T>): { state: LoadState<T>; reload: () => void } {
  const [state, setState] = useState<LoadState<T>>({ kind: 'loading' });
  const run = useRef(0);

  const start = useCallback(() => {
    const id = ++run.current;
    load()
      .then((data) => id === run.current && setState({ kind: 'ready', data }))
      .catch((error: unknown) => id === run.current && setState({ kind: 'error', error }));
  }, [load]);

  useFocusEffect(
    useCallback(() => {
      start();
      return () => {
        // Leaving the screen: an answer that comes later is dropped.
        run.current++;
      };
    }, [start]),
  );

  const reload = useCallback(() => {
    setState({ kind: 'loading' });
    start();
  }, [start]);

  return { state, reload };
}
