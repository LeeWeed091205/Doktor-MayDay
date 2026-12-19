import { changeAdminPassword } from '@/admin/api/profile';
import { Routes } from '@/routes';
import { ChangePasswordScreen } from '@/shared/pages/account/change-password';

/**
 * Task 6.12: "Đổi mật khẩu" of the admin, opened from the Cá nhân tab (AD-70). The design draws no such screen for the admin,
 * so it is the doctor's BS-61. After a change on the backend the admin must sign in again, on the admin sign-in.
 */
export default function AdminChangePasswordScreen() {
  return <ChangePasswordScreen submit={changeAdminPassword} signedOutHref={Routes.admin.passwordChanged()} />;
}
