import { useRouter } from 'expo-router';
import { useRef } from 'react';

import { requestAdminPermission } from '@/admin/api/auth';
import { StateScreen } from '@/patient/components/state-screen';

/**
 * AD-02, body only: the design titles the screen "Xác thực 2 bước" but draws this "no permission" state (see `two-factor.tsx`).
 * The title of the design is not used here. The note under the buttons ("UI ẩn hẳn các thao tác không có quyền; màn này chỉ hiện
 * khi mở bằng liên kết trực tiếp.") is the designer's note, not screen text: it is not shown.
 */
export default function AdminNoPermissionScreen() {
  const router = useRouter();
  // `StateScreen` has no pending state for its main button, so a ref only blocks a double tap.
  const sending = useRef(false);

  async function handleRequest() {
    if (sending.current) return;
    sending.current = true;
    try {
      await requestAdminPermission();
      router.back();
    } catch {
      // ASSUMPTION: the design has no "request sent" or failure state, so the screen stays as it is. Shared operation states come in admin-core-02.
    } finally {
      sending.current = false;
    }
  }

  return (
    <StateScreen
      badgeIcon="StopOutlined"
      title="Vai trò của bạn không có quyền này"
      message="Mục “Bảng ánh xạ UUID ↔ PII” chỉ dành cho Auditor. Yêu cầu cấp quyền sẽ được ghi nhật ký."
      onBack={() => router.back()}
      primaryLabel="Gửi yêu cầu cấp quyền"
      onPrimary={handleRequest}
      secondaryLabel="Quay lại"
      onSecondary={() => router.back()}
    />
  );
}
