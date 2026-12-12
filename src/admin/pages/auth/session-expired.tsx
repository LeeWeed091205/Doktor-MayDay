import { useRouter } from 'expo-router';
import { useEffect } from 'react';

import { clearSession } from '@/shared/auth/session';
import { StateScreen } from '@/patient/components/state-screen';

/**
 * AD-06 "401 Phiên hết hạn": the admin session has ended. The design file lists it in the index but no cell draws it, so this
 * reuses the layout of AD-07 and of BN-07 with copy drafted by the agent. Needs designer sign-off.
 */
export default function AdminSessionExpiredScreen() {
  const router = useRouter();

  // An expired session must not stay on the device, as with BN-07 and BS-05.
  useEffect(() => {
    void clearSession();
  }, []);

  return (
    <StateScreen
      title="Phiên làm việc đã hết hạn"
      message="Để bảo vệ dữ liệu, hệ thống đã đăng xuất. Đăng nhập lại và xác thực 2 bước để tiếp tục."
      primaryLabel="Đăng nhập lại"
      onPrimary={() => router.replace('/admin/login')}
    />
  );
}
