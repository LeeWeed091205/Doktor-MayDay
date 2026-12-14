import { AuthError, loginWithApi } from '@/doctor/api/auth';
import { attachScreeningToPatient } from '@/patient/api/triage';
import { ApiError, getApiBaseUrl } from '@/shared/api/client';
import type { Session } from '@/shared/auth/session';
import { normalizePhone } from '@/shared/components/patients/validate';

// ASSUMPTION: the backend has not published an auth contract yet (B2), so this module is mock-only, like `auth.ts`. The
// design asks for a send limit and for an answer that never says whether a number is registered; the real limit
// and the real SMS are deferred.

/** Told to the patient whatever the number is, so the answer never says whether it is registered (BN-05 note). */
export const NEUTRAL_OTP_MESSAGE = 'Nếu số đã đăng ký, mã sẽ được gửi';

// ASSUMPTION: the OTP of the mock is fixed and never expires, as the reset code of the doctor mock (`MOCK_RESET_CODE`).
export const MOCK_PATIENT_OTP = '135790';

/** Typing this number simulates no network. */
export const MOCK_OFFLINE_PHONE = '0000000000';

// ASSUMPTION [Unverified]: the design states a send limit but not its size; 3 requests is the agent's choice.
export const MAX_OTP_REQUESTS = 3;

const MOCK_LATENCY_MS = 400;

// Same rule as PHONE_PATTERN of components/patients/validate.ts (10 digits, starting with 0).
const PHONE_PATTERN = /^0\d{9}$/;

export class OtpLimitError extends Error {
  constructor() {
    super('otp_limit');
    this.name = 'OtpLimitError';
  }
}

let otpRequests = 0;

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function isValidPhone(text: string): boolean {
  return PHONE_PATTERN.test(normalizePhone(text));
}

/** Gives the send counter back (a successful sign-in starts it again). */
export function resetOtpRequests(): void {
  otpRequests = 0;
}

/**
 * Checks the OTP. A wrong code throws `AuthError('invalid_code')`; the right one gives the patient session and starts
 * the send counter again. `doctorName` stays empty so the `Session` type of the doctor app is unchanged (ASSUMPTION).
 */
export async function verifyOtp(_phone: string, code: string): Promise<Session> {
  await wait(MOCK_LATENCY_MS);
  if (code !== MOCK_PATIENT_OTP) {
    throw new AuthError('invalid_code');
  }
  resetOtpRequests();
  return { token: 'mock-patient-token', doctorName: '', role: 'patient', patientName: 'Nguyễn Thị M.' };
}

/**
 * Pretends to send an OTP. Every valid number succeeds the same way, registered or not. `MOCK_OFFLINE_PHONE` simulates
 * no network; more than `MAX_OTP_REQUESTS` requests in a row hit the limit.
 */
export async function requestOtp(phone: string): Promise<void> {
  await wait(MOCK_LATENCY_MS);

  if (normalizePhone(phone) === MOCK_OFFLINE_PHONE) {
    throw new ApiError('Không có kết nối. Kiểm tra mạng và thử lại.');
  }
  otpRequests += 1;
  if (otpRequests > MAX_OTP_REQUESTS) {
    throw new OtpLimitError();
  }
}

/** Password of the mock patient account. Any valid phone number signs in with it when no backend is configured. */
export const MOCK_PATIENT_PASSWORD = 'Benhnhan@2026';

/**
 * Patient sign-in with phone number and password (spec AUTH_LOGIN: the backend has no OTP). A wrong login throws
 * `AuthError('invalid_credentials')`, a doctor account on the patient tab `AuthError('wrong_role')`.
 * Mock: `MOCK_OFFLINE_PHONE` simulates no network, `MOCK_PATIENT_PASSWORD` signs in any other valid number.
 */
export async function loginPatient(phone: string, password: string): Promise<Session> {
  const normalized = normalizePhone(phone);
  if (getApiBaseUrl()) {
    const session = await loginWithApi(normalized, password, 'patient');
    // The screening done before signing in (BN-01) now belongs to this patient; the session is saved by the caller, so pass the token.
    void attachScreeningToPatient(session.token);
    return session;
  }
  await wait(MOCK_LATENCY_MS);
  if (normalized === MOCK_OFFLINE_PHONE) {
    throw new ApiError('Không có kết nối. Kiểm tra mạng và thử lại.');
  }
  if (password !== MOCK_PATIENT_PASSWORD) {
    throw new AuthError('invalid_credentials');
  }
  return { token: 'mock-patient-token', doctorName: '', role: 'patient', patientName: 'Nguyễn Thị M.' };
}
