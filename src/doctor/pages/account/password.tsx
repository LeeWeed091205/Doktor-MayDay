import { changePassword } from '@/doctor/api/profile';
import { ChangePasswordScreen } from '@/shared/pages/account/change-password';

/** BS-61: change password. The screen is shared with the admin and the patient (task 6.12); the doctor keeps its own mock. */
export default function DoctorChangePasswordScreen() {
  return <ChangePasswordScreen submit={changePassword} signedOutHref="/password-changed" />;
}
