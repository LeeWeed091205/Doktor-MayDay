import { AuthError, loginWithApi } from '@/doctor/api/auth';
import { ApiError, getApiBaseUrl } from '@/shared/api/client';
import type { Session } from '@/shared/auth/session';

// With EXPO_PUBLIC_API_URL set, `adminLogin` calls AUTH_LOGIN. The rest of this module is mock-only: the backend has no
// 2FA, no attempt counting and no permission request.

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

/** `two_factor`: go on to the 2FA step (mock only). `signed_in`: the backend already gave the session. */
export type AdminLoginResult = { kind: 'two_factor' } | { kind: 'signed_in'; session: Session };

/**
 * Step 1 of the admin sign-in (user name and password).
 *
 * With EXPO_PUBLIC_API_URL set it is AUTH_LOGIN for an admin account, and it signs in at once: the backend has no 2FA, and
 * a 2FA step that accepts a fixed code would only look secure. A non-admin account throws `AuthError('wrong_role')`.
 *
 * Mock: succeeds only for `ADMIN_MOCK_ACCOUNT` and then needs `verifyAdminTwoFactor`; `ADMIN_MOCK_OFFLINE_USERNAME`
 * simulates no network, `ADMIN_MOCK_LOCKED_USERNAME` a locked account, anything else is a wrong login.
 */
export async function adminLogin(username: string, password: string): Promise<AdminLoginResult> {
  if (getApiBaseUrl()) {
    return { kind: 'signed_in', session: await loginWithApi(username, password, 'admin') };
  }

  await wait(MOCK_LATENCY_MS);

  const normalized = username.trim().toLowerCase();

  if (normalized === ADMIN_MOCK_OFFLINE_USERNAME) {
    throw new ApiError('Không có kết nối. Kiểm tra mạng và thử lại.');
  }
  if (normalized === ADMIN_MOCK_LOCKED_USERNAME) {
    throw new AuthError('locked');
  }
  if (normalized === ADMIN_MOCK_ACCOUNT.username && password === ADMIN_MOCK_ACCOUNT.password) {
    return { kind: 'two_factor' };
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
