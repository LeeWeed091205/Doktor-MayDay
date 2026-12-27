import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect } from 'react';

import { clearSession } from '@/shared/auth/session';
import { SESSION_REPLACED_COPY, toSessionEndReason } from '@/shared/auth/session-end';
import { StateScreen } from '@/patient/components/state-screen';

/**
 * BN-07: 401, the session has ended. The design file has no screen for it (the index lists "401 Phiên hết hạn" but no cell
 * draws it), so this reuses the layout of BN-08 with copy drafted by the agent. Needs designer sign-off.
 */
export default function PatientExpiredScreen() {
  const router = useRouter();
  // 'replaced' when the account signed in on another device (set by the root layout).
  const replaced = toSessionEndReason(useLocalSearchParams<{ reason?: string }>().reason) === 'replaced';

  // An expired session must not stay on the device, as with BS-05 of the doctor app.
  useEffect(() => {
    void clearSession();
  }, []);

  return (
    <StateScreen
      title={replaced ? SESSION_REPLACED_COPY.title : 'Phiên đăng nhập đã hết hạn'}
      message={
        replaced
          ? SESSION_REPLACED_COPY.message
          : 'Để bảo vệ thông tin của bạn, ứng dụng đã đăng xuất. Đăng nhập lại bằng số điện thoại để tiếp tục.'
      }
      primaryLabel="Đăng nhập lại"
      onPrimary={() => router.replace('/phone-login')}
    />
  );
}
