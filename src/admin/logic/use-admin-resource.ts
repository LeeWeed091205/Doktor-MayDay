import { useCallback, useEffect, useRef, useState } from 'react';

import { RetryExhaustedError, withRetry } from '@/admin/logic/retry';

export type ResourceState<T> =
  | { kind: 'loading'; attempt: number }
  | { kind: 'ready'; data: T }
  | { kind: 'error'; attempts: number; error: unknown };

export type AdminResource<T> = {
  state: ResourceState<T>;
  /** Loads again from the start: the state goes back to `loading` and the retry counter restarts. */
  reload: () => void;
};

/**
 * Loads data for an admin screen. A failed load is retried with backoff (`withRetry`); only after the last attempt does the
 * state become `error`, which `AdminResourceView` shows as AD-71 "Không tải được ...". `load` is kept in a ref, so a new
 * function each render does not reload.
 */
export function useAdminResource<T>(load: () => Promise<T>): AdminResource<T> {
  const [state, setState] = useState<ResourceState<T>>({ kind: 'loading', attempt: 1 });
  const [round, setRound] = useState(0);
  const loadRef = useRef(load);

  // Declared before the loading effect, so it runs first and the load always uses the latest function.
  useEffect(() => {
    loadRef.current = load;
  });

  useEffect(() => {
    let active = true;

    withRetry(() => loadRef.current(), {
      onAttempt: (attempt) => active && setState({ kind: 'loading', attempt }),
    })
      .then((data) => active && setState({ kind: 'ready', data }))
      .catch((error: unknown) => {
        if (!active) {
          return;
        }
        const attempts = error instanceof RetryExhaustedError ? error.attempts : 1;
        setState({ kind: 'error', attempts, error: error instanceof RetryExhaustedError ? error.cause : error });
      });

    return () => {
      active = false;
    };
  }, [round]);

  const reload = useCallback(() => {
    setState({ kind: 'loading', attempt: 1 });
    setRound((value) => value + 1);
  }, []);

  return { state, reload };
}
