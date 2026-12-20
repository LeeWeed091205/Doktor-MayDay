import { MOCK_PATIENT_PASSWORD } from '@/patient/api/auth';
import { ApiError, getApiBaseUrl } from '@/shared/api/client';
import * as authService from '@/shared/api/services/auth';
import { clearSession } from '@/shared/auth/session';

// Task 6.2: the patient's own account. The avatar calls are the doctor's (`PUT` and `DELETE /profile/avatar` work for any
// role), re-exported here so the patient screens do not reach into src/doctor/ themselves.
export { removeAvatar, uploadAvatar } from '@/doctor/api/profile';

/**
 * "Đổi mật khẩu" (AUTH_CHANGE_PASSWORD). A wrong current password is an `ApiError` with status 401 (code 1007), which the
 * shared screen shows on the field. Resolves to true when the patient must sign in again.
 *
 * Backend: a success revokes every token of the account and gives no new one, so the session is cleared here.
 * Mock: checks the current password against the mock patient (`Benhnhan@2026`) and keeps the session; the mock password
 * does not change.
 */
export async function changePatientPassword(current: string, next: string): Promise<boolean> {
  if (!getApiBaseUrl()) {
    if (current !== MOCK_PATIENT_PASSWORD) {
      throw new ApiError('Mật khẩu hiện tại không đúng.', 401);
    }
    return false;
  }

  await authService.changePassword({
    body: { current_password: current, new_password: next, confirm_password: next },
  });
  await clearSession();
  return true;
}
