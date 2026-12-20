import { changePatientPassword } from '@/patient/api/account';
import { ChangePasswordScreen } from '@/shared/pages/account/change-password';

/** "Đổi mật khẩu" of the patient (task 6.2), opened from BN-66. The screen is shared with the doctor and the admin (6.12). */
export default function PatientChangePasswordScreen() {
  return <ChangePasswordScreen submit={changePatientPassword} signedOutHref="/password-changed" />;
}
