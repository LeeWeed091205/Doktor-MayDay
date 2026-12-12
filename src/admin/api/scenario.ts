import { router } from 'expo-router';

import { ApiError } from '@/shared/api/client';
import { clearSession } from '@/shared/auth/session';

// ASSUMPTION: the backend has not published a contract (B2), so every admin API is a mock. They all go through
// `adminRequest`, so one switch (`setAdminScenario`, used by `/dev/admin`) makes every admin screen show its empty or
// failed state. The scenario is a module variable: it is lost on reload, which is fine for a dev switch.

export type AdminScenario = 'ok' | 'empty' | 'fail' | 'expired';

export const ADMIN_MOCK_LATENCY_MS = 400;

let scenario: AdminScenario = 'ok';

export function getAdminScenario(): AdminScenario {
  return scenario;
}

export function setAdminScenario(next: AdminScenario): void {
  scenario = next;
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Runs a mock admin request. Waits `ADMIN_MOCK_LATENCY_MS`, then: `fail` throws a new `ApiError` every call (no state is
 * remembered, so a retry fails again); `expired` ends the session as a real 401 would (AD-06); `empty` returns `empty()` when
 * given, else `data()`; `ok` returns `data()`.
 */
export async function adminRequest<T>(data: () => T, empty?: () => T): Promise<T> {
  await wait(ADMIN_MOCK_LATENCY_MS);

  if (scenario === 'fail') {
    throw new ApiError('Máy chủ không phản hồi.', 503);
  }

  if (scenario === 'expired') {
    // ASSUMPTION [Inference]: a real 401 from the server is handled the same way. The session is cleared and AD-06 replaces the stack.
    void clearSession();
    router.replace('/admin/session-expired');
    throw new ApiError('Phiên làm việc đã hết hạn.', 401);
  }

  if (scenario === 'empty') {
    return empty?.() ?? data();
  }

  return data();
}
