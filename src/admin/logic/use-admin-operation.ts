import { useCallback, useEffect, useRef, useState } from 'react';

import { ADMIN_MAX_ATTEMPTS, backoffDelayMs } from '@/admin/logic/retry';

export type OperationPhase = 'idle' | 'running' | 'success' | 'error';

export type AdminOperation<T> = {
  phase: OperationPhase;
  /** Attempt that is running, or the last one that ran (0 while `idle`). */
  attempt: number;
  maxAttempts: number;
  /** True after a failure when fewer than `maxAttempts` attempts have run. */
  canRetry: boolean;
  result?: T;
  error?: unknown;
  /** Starts attempt 1. Resolves `true` on success. Ignored (resolves `false`) while an attempt is running. */
  run: () => Promise<boolean>;
  /** After a failure with `canRetry`: waits the backoff, then runs the next attempt. Otherwise resolves `false`. */
  retry: () => Promise<boolean>;
  reset: () => void;
};

type OperationState<T> = { phase: OperationPhase; attempt: number; result?: T; error?: unknown };

/**
 * A user action on the backend (AD-72): idle, running, success or error. A failed action can be retried by the user up to
 * `maxAttempts` times in total (default `ADMIN_MAX_ATTEMPTS`), each retry after a backoff. Two attempts never overlap.
 */
export function useAdminOperation<T>(
  task: () => Promise<T>,
  options: { maxAttempts?: number } = {},
): AdminOperation<T> {
  const maxAttempts = options.maxAttempts ?? ADMIN_MAX_ATTEMPTS;
  const [state, setState] = useState<OperationState<T>>({ phase: 'idle', attempt: 0 });
  const taskRef = useRef(task);
  useEffect(() => {
    taskRef.current = task;
  });
  // Mirrors state in refs so a double tap in the same frame cannot start two attempts.
  const busyRef = useRef(false);
  const attemptRef = useRef(0);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const execute = useCallback(async (attempt: number): Promise<boolean> => {
    busyRef.current = true;
    attemptRef.current = attempt;
    setState({ phase: 'running', attempt });
    try {
      const result = await taskRef.current();
      if (mountedRef.current) {
        setState({ phase: 'success', attempt, result });
      }
      return true;
    } catch (error) {
      if (mountedRef.current) {
        setState({ phase: 'error', attempt, error });
      }
      return false;
    } finally {
      busyRef.current = false;
    }
  }, []);

  const run = useCallback(async () => {
    if (busyRef.current) {
      return false;
    }
    return execute(1);
  }, [execute]);

  const retry = useCallback(async () => {
    if (busyRef.current || attemptRef.current < 1 || attemptRef.current >= maxAttempts) {
      return false;
    }
    const failed = attemptRef.current;
    busyRef.current = true;
    // Show the next attempt number during the backoff wait: AD-72 reads "lần 2/3" while the user waits.
    setState((current) => ({ phase: 'running', attempt: failed + 1, result: current.result }));
    await new Promise<void>((resolve) => setTimeout(resolve, backoffDelayMs(failed)));
    if (!mountedRef.current) {
      busyRef.current = false;
      return false;
    }
    return execute(failed + 1);
  }, [execute, maxAttempts]);

  const reset = useCallback(() => {
    if (busyRef.current) {
      return;
    }
    attemptRef.current = 0;
    setState({ phase: 'idle', attempt: 0 });
  }, []);

  return {
    phase: state.phase,
    attempt: state.attempt,
    maxAttempts,
    canRetry: state.phase === 'error' && state.attempt < maxAttempts,
    result: state.result,
    error: state.error,
    run,
    retry,
    reset,
  };
}
