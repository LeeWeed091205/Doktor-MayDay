import { ApiError, getApiBaseUrl, isApiError } from '@/shared/api/client';
import type { LoginResponse } from '@/shared/api/generated/schema';
import { ResponseCode } from '@/shared/api/response-codes';
import * as authService from '@/shared/api/services/auth';
import type { Session } from '@/shared/auth/session';
import { normalizePhone } from '@/shared/components/patients/validate';

// With EXPO_PUBLIC_API_URL set, these calls go to the backend (AUTH_*). Without it the mock below answers, scripted by
// the identifier typed in. Attempt counting and the lock are not in the spec.
export type AuthErrorKind = 'invalid_credentials' | 'locked' | 'invalid_code' | 'wrong_role';

export class AuthError extends Error {
  readonly kind: AuthErrorKind;
  /** Only set for `invalid_credentials`, and only by the mock: the spec has no attempt counter. */
  readonly attemptsLeft?: number;

  constructor(kind: AuthErrorKind, attemptsLeft?: number) {
    super(kind);
    this.name = 'AuthError';
    this.kind = kind;
    this.attemptsLeft = attemptsLeft;
  }
}

// Fictional accounts only (".example" is a reserved domain).
export const MOCK_ACCOUNT = { email: 'bacsi@mayday.example', password: 'Demo@2026' };
export const MOCK_OFFLINE_EMAIL = 'matmang@mayday.example';
export const MOCK_LOCKED_EMAIL = 'khoa@mayday.example';

// The design (BS-01b) shows "3 attempts left"; shown for any wrong login until real counting exists.
const MOCK_ATTEMPTS_LEFT = 3;

const MOCK_LATENCY_MS = 400;

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Maps `role_name` of the backend to the role of the app. The backend seeds `admin`, `bac_si`, `dieu_duong` and
 * `benh_nhan` (backend/sql/init.sql). The team builds no nurse app: a `dieu_duong` account lands in the doctor app.
 */
export function toSessionRole(roleName: string): NonNullable<Session['role']> {
  const name = roleName.trim().toUpperCase();
  if (name.includes('ADMIN') || name.includes('QUAN_TRI') || name.includes('QUẢN TRỊ')) return 'admin';
  if (name.includes('PATIENT') || name.includes('BENH_NHAN') || name.includes('BỆNH NHÂN')) return 'patient';
  return 'doctor';
}

/** The session of a login or refresh answer. Throws when a field the app cannot work without is missing. */
export function toSession(data: LoginResponse): Session {
  const user = data.user;
  if (!data.access_token || !user?.role_name) {
    throw new ApiError('Phản hồi đăng nhập của máy chủ thiếu dữ liệu.');
  }
  const role = toSessionRole(user.role_name);
  const name = user.full_name ?? '';
  return {
    token: data.access_token,
    refreshToken: data.refresh_token,
    userId: user.user_id,
    personId: user.person_id,
    username: user.username,
    role,
    doctorName: role === 'doctor' ? name : '',
    patientName: role === 'patient' ? name : undefined,
    adminName: role === 'admin' ? name : undefined,
  };
}

/**
 * Spec AUTH_LOGIN. `identifier` is a username or a phone number. Throws `AuthError('invalid_credentials')` for a wrong
 * login and `AuthError('wrong_role')` when the account is not of `expectedRole`.
 */
export async function loginWithApi(
  identifier: string,
  password: string,
  expectedRole: NonNullable<Session['role']>,
): Promise<Session> {
  let data: LoginResponse;
  try {
    data = await authService.login({ body: { login_identifier: identifier.trim(), password } });
  } catch (error) {
    // A wrong identifier, a wrong password and an inactive account are all answered alike (401, 1007).
    if (isApiError(error, ResponseCode.INVALID_CREDENTIALS) || (error instanceof ApiError && error.status === 401)) {
      throw new AuthError('invalid_credentials');
    }
    throw error;
  }
  // The backend answers an inactive account like a wrong password; this only guards a change on its side.
  if (data.user?.is_active === false) {
    throw new AuthError('locked');
  }
  const session = toSession(data);
  if (session.role !== expectedRole) {
    // Signed in with the wrong tab: revoke the refresh token the backend just issued, then refuse.
    void authService
      .logout(
        { body: { refresh_token: data.refresh_token } },
        { anonymous: true, headers: { Authorization: `Bearer ${session.token}` } },
      )
      .catch(() => undefined);
    throw new AuthError('wrong_role');
  }
  return session;
}

/**
 * Doctor sign-in. Mock scenarios: the mock account succeeds, `MOCK_OFFLINE_EMAIL` simulates no network,
 * `MOCK_LOCKED_EMAIL` simulates a locked account, anything else is a wrong login.
 */
export async function login(identifier: string, password: string): Promise<Session> {
  if (getApiBaseUrl()) {
    return loginWithApi(identifier, password, 'doctor');
  }

  await wait(MOCK_LATENCY_MS);

  const normalized = identifier.trim().toLowerCase();

  if (normalized === MOCK_OFFLINE_EMAIL) {
    throw new ApiError('Không có kết nối. Kiểm tra mạng và thử lại.');
  }
  if (normalized === MOCK_LOCKED_EMAIL) {
    throw new AuthError('locked');
  }
  if (normalized === MOCK_ACCOUNT.email && password === MOCK_ACCOUNT.password) {
    return { token: 'mock-token', doctorName: 'BS. Trần Minh Anh', role: 'doctor' };
  }
  throw new AuthError('invalid_credentials', MOCK_ATTEMPTS_LEFT);
}

export const MOCK_RESET_CODE = '482716';

// The reset flow spans three screens. The spec (AUTH_FORGOT_PASSWORD, AUTH_RESET_PASSWORD) needs the phone number and
// the code together at the last step, so both are kept here between screens. Cleared once the password is reset.
const resetFlow: { phone: string; code: string } = { phone: '', code: '' };

/** The phone number the code was sent to, masked as "••• ••• 289" for the screen. */
export function getResetDestination(): string {
  const digits = resetFlow.phone;
  return digits ? `••• ••• ${digits.slice(-3)}` : '';
}

/** The phone number of the current reset flow, for "send again". */
export function getResetPhone(): string {
  return resetFlow.phone;
}

/** Spec AUTH_FORGOT_PASSWORD: sends a code by SMS to `phone`. The answer is the same whether the number is registered. */
export async function sendResetCode(phone: string): Promise<void> {
  const normalized = normalizePhone(phone);
  resetFlow.phone = normalized;
  resetFlow.code = '';
  if (getApiBaseUrl()) {
    await authService.forgotPassword({ body: { phone_number: normalized } });
    return;
  }
  // Mock: the code is always `MOCK_RESET_CODE` and never expires.
  await wait(MOCK_LATENCY_MS);
}

/**
 * Keeps the code for the last step. The spec has no separate check, so with the backend a wrong code is only found by
 * `resetPassword` (code 1008). The mock checks it here, as the design shows the error on the code screen.
 */
export async function verifyResetCode(code: string): Promise<void> {
  if (getApiBaseUrl()) {
    resetFlow.code = code;
    return;
  }
  await wait(MOCK_LATENCY_MS);
  if (code !== MOCK_RESET_CODE) {
    throw new AuthError('invalid_code');
  }
  resetFlow.code = code;
}

/** Spec AUTH_RESET_PASSWORD. A wrong or expired code throws `AuthError('invalid_code')`. */
export async function resetPassword(newPassword: string): Promise<void> {
  if (getApiBaseUrl()) {
    try {
      await authService.resetPassword({
        body: {
          phone_number: resetFlow.phone,
          reset_token: resetFlow.code,
          new_password: newPassword,
          confirm_password: newPassword,
        },
      });
    } catch (error) {
      if (isApiError(error, ResponseCode.VERIFICATION_FAILED) || (error instanceof ApiError && error.status === 401)) {
        throw new AuthError('invalid_code');
      }
      throw error;
    }
  } else {
    await wait(MOCK_LATENCY_MS);
  }
  resetFlow.phone = '';
  resetFlow.code = '';
}

// One-shot flag: `simulateSessionExpiry` arms it, the next `checkSession` consumes it.
let sessionExpiryArmed = false;

export function simulateSessionExpiry(): void {
  sessionExpiryArmed = true;
}

/** Stands in for any authenticated call: answers 401 once after `simulateSessionExpiry`, otherwise succeeds. */
export async function checkSession(): Promise<void> {
  await wait(MOCK_LATENCY_MS);
  if (sessionExpiryArmed) {
    sessionExpiryArmed = false;
    throw new ApiError('Phiên làm việc đã hết hạn.', 401);
  }
}
