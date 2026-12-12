import { ApiError } from '@/shared/api/client';

/** AD-72: "Thử lại tối đa 3 lần với backoff". The only place that holds the number 3. */
export const ADMIN_MAX_ATTEMPTS = 3;

/**
 * Wait before attempt `attempt + 1`, after attempt `attempt` failed (1-based): 400 ms, 800 ms, 1600 ms...
 * ASSUMPTION [Unverified]: the SPEC only says "backoff" and gives no duration; doubling from 400 ms is the agent's choice.
 */
export function backoffDelayMs(attempt: number): number {
  return 400 * 2 ** (attempt - 1);
}

/** Thrown by `withRetry` when the task failed on every allowed attempt, or failed with an error that is not worth retrying. */
export class RetryExhaustedError extends Error {
  readonly attempts: number;
  readonly cause: unknown;

  constructor(attempts: number, cause: unknown) {
    super(cause instanceof Error ? cause.message : 'The task failed.');
    this.name = 'RetryExhaustedError';
    this.attempts = attempts;
    this.cause = cause;
  }
}

type RetryOptions = {
  maxAttempts?: number;
  /** Called with the attempt number (1-based) just before each attempt runs. */
  onAttempt?: (attempt: number) => void;
  isRetryable?: (error: unknown) => boolean;
  sleep?: (ms: number) => Promise<void>;
};

// A 4xx answer means the request itself is wrong, so asking again gives the same answer.
function isRetryableByDefault(error: unknown): boolean {
  return !(error instanceof ApiError && error.status !== undefined && error.status >= 400 && error.status <= 499);
}

function defaultSleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Runs `task` up to `maxAttempts` times (default `ADMIN_MAX_ATTEMPTS`), waiting `backoffDelayMs(attempt)` between tries.
 * Rejects with `RetryExhaustedError` (carrying `attempts` and the last error as `cause`).
 */
export async function withRetry<T>(task: () => Promise<T>, options: RetryOptions = {}): Promise<T> {
  const { maxAttempts = ADMIN_MAX_ATTEMPTS, onAttempt, isRetryable = isRetryableByDefault, sleep = defaultSleep } = options;

  for (let attempt = 1; ; attempt += 1) {
    onAttempt?.(attempt);
    try {
      return await task();
    } catch (error) {
      if (attempt >= maxAttempts || !isRetryable(error)) {
        throw new RetryExhaustedError(attempt, error);
      }
      await sleep(backoffDelayMs(attempt));
    }
  }
}
