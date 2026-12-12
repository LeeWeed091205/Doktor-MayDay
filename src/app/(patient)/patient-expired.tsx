import { useRouter } from 'expo-router';
import { useEffect } from 'react';

import { clearSession } from '@/shared/auth/session';
import { StateScreen } from '@/patient/components/state-screen';

/**
 * BN-07: 401, the session has ended. The design file has no screen for it (the index lists "401 Phiên hết hạn" but no cell
 * draws it), so this reuses the layout of BN-08 with copy drafted by the agent. Needs designer sign-off.
 */
export default function PatientExpiredScreen() {
  const router = useRouter();

  // An expired session must not stay on the device, as with BS-05 of the doctor app.
  useEffect(() => {
    void clearSession();
  }, []);

  return (
    <StateScreen
      title="Phiên đăng nhập đã hết hạn"
      message="Để bảo vệ thông tin của bạn, ứng dụng đã đăng xuất. Đăng nhập lại bằng số điện thoại để tiếp tục."
      primaryLabel="Đăng nhập lại"
      onPrimary={() => router.replace('/phone-login')}
    />
  );
}
