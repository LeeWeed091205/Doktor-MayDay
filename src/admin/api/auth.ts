import { AuthError } from '@/doctor/api/auth';
import { ApiError } from '@/shared/api/client';
import type { Session } from '@/shared/auth/session';

// ASSUMPTION: the backend has not published an auth contract yet (B2), so this module is mock-only, like `auth.ts` and
// `patient-auth.ts`. Real attempt counting, the 15-minute lock and the authenticator-app check are deferred.

// ASSUMPTION: the password is the agent's choice (the design only shows a filled field); the user name comes from AD-70.
// Fictional account only.
export const ADMIN_MOCK_ACCOUNT = { username: 'tran.thu.ha', password: 'Admin@2026' };

/** Typing this user name simulates no network. */
export const ADMIN_MOCK_OFFLINE_USERNAME = 'matmang.admin';

/** Typing this user name simulates a locked account. */
export const ADMIN_MOCK_LOCKED_USERNAME = 'khoa.admin';

// ASSUMPTION: the 2FA code of the mock is fixed and never expires, as the reset code of the doctor mock (`MOCK_RESET_CODE`).
export const MOCK_ADMIN_TWO_FACTOR_CODE = '246810';

// ASSUMPTION [Unverified]: shown for any wrong login until real counting exists, as `MOCK_ATTEMPTS_LEFT` in `auth.ts`.
export const ADMIN_ATTEMPTS_LEFT = 3;

const MOCK_LATENCY_MS = 400;

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Step 1 of the admin sign-in (user name and password). Succeeds only for `ADMIN_MOCK_ACCOUNT`;
 * `ADMIN_MOCK_OFFLINE_USERNAME` simulates no network, `ADMIN_MOCK_LOCKED_USERNAME` a locked account, anything else is a
 * wrong login. No session yet: the session comes from `verifyAdminTwoFactor`.
 */
export async function adminLogin(username: string, password: string): Promise<void> {
  await wait(MOCK_LATENCY_MS);

  const normalized = username.trim().toLowerCase();

  if (normalized === ADMIN_MOCK_OFFLINE_USERNAME) {
    throw new ApiError('Không có kết nối. Kiểm tra mạng và thử lại.');
  }
  if (normalized === ADMIN_MOCK_LOCKED_USERNAME) {
    throw new AuthError('locked');
  }
  if (normalized === ADMIN_MOCK_ACCOUNT.username && password === ADMIN_MOCK_ACCOUNT.password) {
    return;
  }
  throw new AuthError('invalid_credentials', ADMIN_ATTEMPTS_LEFT);
}

/**
 * Step 2: checks the 2FA code. A wrong code throws `AuthError('invalid_code')`; the right one gives the admin session.
 * `doctorName` stays empty so the `Session` type of the doctor app is unchanged (ASSUMPTION, as the patient mock).
 */
export async function verifyAdminTwoFactor(_username: string, code: string): Promise<Session> {
  await wait(MOCK_LATENCY_MS);
  if (code !== MOCK_ADMIN_TWO_FACTOR_CODE) {
    throw new AuthError('invalid_code');
  }
  return { token: 'mock-admin-token', doctorName: '', role: 'admin', adminName: 'Trần Thu Hà' };
}

/** Pretends to send a permission request (AD-02). ASSUMPTION: the backend logs the request, as the screen says. */
export async function requestAdminPermission(): Promise<void> {
  await wait(MOCK_LATENCY_MS);
}
