import { useRouter } from 'expo-router';

import { StateScreen } from '@/patient/components/state-screen';

/**
 * BN-08: 403, the record belongs to another account. The design draws it in the cell titled "BN-06 Nhập mã OTP" (the cell
 * has no OTP screen), under a header that reads "← Nhập mã OTP"; that title does not fit a 403, so only the arrow is kept.
 */
export default function AccessDeniedScreen() {
  const router = useRouter();

  return (
    <StateScreen
      badgeIcon="StopOutlined"
      title="Bạn không có quyền xem hồ sơ này"
      message="Hồ sơ thuộc tài khoản khác. Kiểm tra lại số điện thoại đang đăng nhập."
      onBack={() => router.back()}
      primaryLabel="Về trang Hôm nay"
      onPrimary={() => router.replace('/today')}
      // ASSUMPTION: the design gives no target for "Liên hệ hỗ trợ" (no hotline number or support page yet), so it only goes back.
      secondaryLabel="Liên hệ hỗ trợ"
      onSecondary={() => router.back()}
    />
  );
}
