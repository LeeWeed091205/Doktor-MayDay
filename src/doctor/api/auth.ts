import { ApiError } from '@/shared/api/client';
import type { Session } from '@/shared/auth/session';

// ASSUMPTION: the backend has not published an auth contract yet, so this module is mock-only and scripted by the
// email typed in. Real attempt counting and the 15-minute lock are deliberately not implemented (core logic is deferred).
export type AuthErrorKind = 'invalid_credentials' | 'locked' | 'invalid_code';

export class AuthError extends Error {
  readonly kind: AuthErrorKind;
  /** Only set for `invalid_credentials`. */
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
 * Scenarios: the mock account succeeds, `MOCK_OFFLINE_EMAIL` simulates no network, `MOCK_LOCKED_EMAIL` simulates a
 * locked account, anything else is a wrong login.
 */
export async function login(email: string, password: string): Promise<Session> {
  await wait(MOCK_LATENCY_MS);

  const normalized = email.trim().toLowerCase();

  if (normalized === MOCK_OFFLINE_EMAIL) {
    throw new ApiError('Không có kết nối. Kiểm tra mạng và thử lại.');
  }
  if (normalized === MOCK_LOCKED_EMAIL) {
    throw new AuthError('locked');
  }
  if (normalized === MOCK_ACCOUNT.email && password === MOCK_ACCOUNT.password) {
    return { token: 'mock-token', doctorName: 'BS. Trần Minh Anh' };
  }
  throw new AuthError('invalid_credentials', MOCK_ATTEMPTS_LEFT);
}

export type ResetChannelId = 'sms' | 'email';

export type ResetChannel = {
  id: ResetChannelId;
  label: string;
  /** Masked destination as the design shows it. */
  masked: string;
};

export const MOCK_RESET_CODE = '482716';

const RESET_CHANNELS: ResetChannel[] = [
  { id: 'sms', label: 'Qua SMS', masked: '+84 ••• ••• 289' },
  { id: 'email', label: 'Qua email công vụ', masked: 'ng•••••a@bvdl.vn' },
];

export function getResetChannels(): ResetChannel[] {
  return RESET_CHANNELS;
}

/** Pretends to send a code. The code is always `MOCK_RESET_CODE`, and it never expires in this mock. */
export async function sendResetCode(_channel: ResetChannelId): Promise<void> {
  await wait(MOCK_LATENCY_MS);
}

export async function verifyResetCode(code: string): Promise<void> {
  await wait(MOCK_LATENCY_MS);
  if (code !== MOCK_RESET_CODE) {
    throw new AuthError('invalid_code');
  }
}

export async function resetPassword(_newPassword: string): Promise<void> {
  await wait(MOCK_LATENCY_MS);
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
