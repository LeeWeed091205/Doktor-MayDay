import { Redirect, useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ADMIN_MOCK_ACCOUNT, ADMIN_MOCK_LOCKED_USERNAME, ADMIN_MOCK_OFFLINE_USERNAME, MOCK_ADMIN_TWO_FACTOR_CODE } from '@/admin/api/auth';
import { advanceHisSyncForDev, resetHisMock } from '@/admin/api/his';
import { listAuditorNotices, getExportPiiScenario, resetExportMock, setExportPiiScenario } from '@/admin/api/export';
import { resetDraftConflictMock } from '@/admin/api/templates';
import { adminRequest, getAdminScenario, setAdminScenario, type AdminScenario } from '@/admin/api/scenario';
import { useAdminOperation } from '@/admin/logic/use-admin-operation';
import { clearSession, saveSession } from '@/shared/auth/session';
import { AdminEmptyState, AdminLoadError } from '@/admin/components/states';
import { OperationStatus, OperationStatusRow } from '@/admin/components/operation-status';
import { ThemedText } from '@/shared/components/themed-text';
import { ThemedView } from '@/shared/components/themed-view';
import { Button } from '@/shared/components/ui/button';
import { Spacing } from '@/shared/constants/theme';
import { Routes } from '@/routes';

/** Dev-only entry to the admin screens and their mock scenarios. Not part of the product. */
export default function AdminDevScreen() {
  const router = useRouter();
  const [scenario, setScenario] = useState<AdminScenario>(getAdminScenario());
  const [retryTaps, setRetryTaps] = useState(0);
  const [piiScenario, setPiiScenario] = useState(getExportPiiScenario());
  const [auditorNotices, setAuditorNotices] = useState<number | null>(null);
  // A fake action that follows the scenario: with `fail` every attempt fails, so the 3-attempt retry can be watched.
  const operation = useAdminOperation(() => adminRequest(() => true));

  function chooseScenario(next: AdminScenario) {
    setAdminScenario(next);
    setScenario(next);
  }

  function choosePiiScenario(next: 'clean' | 'pii') {
    setExportPiiScenario(next);
    setPiiScenario(next);
  }

  async function refreshAuditorNotices() {
    setAuditorNotices((await listAuditorNotices()).length);
  }

  async function handleMockSession() {
    await saveSession({ token: 'mock-admin-token', doctorName: '', role: 'admin', adminName: 'Trần Thu Hà' }, false);
    router.push('/admin/overview');
  }

  if (!__DEV__) {
    return <Redirect href="/" />;
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.container}>
        <ScrollView contentContainerStyle={styles.content}>
          <ThemedText type="subtitle">Màn quản trị</ThemedText>

          <View style={styles.group}>
            <Button label="Đăng nhập admin (AD-01)" variant="secondary" onPress={() => router.push('/admin/login')} />
            <Button label="Màn không có quyền (AD-02)" variant="secondary" onPress={() => router.push('/admin/no-permission')} />
            <Button label="Mở Tổng quan (cần phiên admin)" variant="secondary" onPress={() => router.push('/admin/overview')} />
            <Button label="Tạo phiên admin giả, bỏ qua 2FA" variant="secondary" onPress={handleMockSession} />
            <Button label="Xoá phiên" variant="secondary" onPress={() => clearSession()} />
          </View>

          <View style={styles.group}>
            <ThemedText type="smallBold" themeColor="textSecondary">
              Kịch bản mock đăng nhập admin
            </ThemedText>
            <ThemedText type="small">
              Thành công: {ADMIN_MOCK_ACCOUNT.username} / {ADMIN_MOCK_ACCOUNT.password}
            </ThemedText>
            <ThemedText type="small">Mã 2FA đúng: {MOCK_ADMIN_TWO_FACTOR_CODE} (mã khác báo sai)</ThemedText>
            <ThemedText type="small">Mất mạng: {ADMIN_MOCK_OFFLINE_USERNAME}</ThemedText>
            <ThemedText type="small">Tài khoản bị khoá: {ADMIN_MOCK_LOCKED_USERNAME}</ThemedText>
            <ThemedText type="small">Thông tin khác: sai mật khẩu, luôn báo còn 3 lần</ThemedText>
          </View>

          <View style={styles.group}>
            <ThemedText type="smallBold" themeColor="textSecondary">
              Kịch bản giả của admin
            </ThemedText>
            <ThemedText type="small">Đang chọn: {scenario}</ThemedText>
            <Button label="ok" variant={scenario === 'ok' ? 'primary' : 'secondary'} onPress={() => chooseScenario('ok')} />
            <Button label="empty" variant={scenario === 'empty' ? 'primary' : 'secondary'} onPress={() => chooseScenario('empty')} />
            <Button label="fail" variant={scenario === 'fail' ? 'primary' : 'secondary'} onPress={() => chooseScenario('fail')} />
            <Button label="expired (401, AD-06)" variant={scenario === 'expired' ? 'primary' : 'secondary'} onPress={() => chooseScenario('expired')} />
            <Button label="Mở Cá nhân (AD-70, cần phiên admin)" variant="secondary" onPress={() => router.push('/admin/me')} />
          </View>

          <View style={styles.group}>
            <ThemedText type="smallBold" themeColor="textSecondary">
              Màn giám sát (cần phiên admin)
            </ThemedText>
            <Button label="Chất lượng dữ liệu (AD-11)" variant="secondary" onPress={() => router.push('/admin/quality')} />
            <Button label="An toàn 24 giờ (AD-12)" variant="secondary" onPress={() => router.push('/admin/safety')} />
            <Button label="CDSS & nghiên cứu (AD-13)" variant="secondary" onPress={() => router.push('/admin/cdss')} />
            <Button label="Hoạt động bất thường (AD-14)" variant="secondary" onPress={() => router.push('/admin/anomalies')} />
          </View>

          <View style={styles.group}>
            <ThemedText type="smallBold" themeColor="textSecondary">
              Nhật ký và truy vết (cần phiên admin)
            </ThemedText>
            {/* The cast: the generated route types list this index route as "/admin/logs/index". */}
            <Button label="Nhật ký hệ thống (AD-50)" variant="secondary" onPress={() => router.push('/admin/logs' as Href)} />
            <Button
              label="Chi tiết sự kiện (AD-51)"
              variant="secondary"
              onPress={() => router.push({ pathname: '/admin/logs/event/[id]', params: { id: 'evt-0940' } })}
            />
            <Button label="Truy cập PII (AD-52)" variant="secondary" onPress={() => router.push('/admin/logs/pii')} />
            <Button label="Bộ lọc (AD-53)" variant="secondary" onPress={() => router.push('/admin/logs/filter')} />
            <Button label="Xuất nhật ký (AD-54)" variant="secondary" onPress={() => router.push('/admin/logs/export')} />
          </View>

          <View style={styles.group}>
            <ThemedText type="smallBold" themeColor="textSecondary">
              Người dùng (cần phiên admin)
            </ThemedText>
            <Button label="Người dùng · bác sĩ (AD-20)" variant="secondary" onPress={() => router.push('/admin/users')} />
            <Button label="Bệnh nhân (AD-25)" variant="secondary" onPress={() => router.push('/admin/patients')} />
            <Button label="Nghiên cứu viên (AD-26)" variant="secondary" onPress={() => router.push('/admin/researchers')} />
            <Button
              label="Chi tiết tài khoản (AD-21)"
              variant="secondary"
              onPress={() => router.push({ pathname: '/admin/accounts/[id]', params: { id: 'doctor-an' } })}
            />
            <Button label="Thêm bác sĩ (AD-22)" variant="secondary" onPress={() => router.push('/admin/accounts/new')} />
            <Button label="Chờ duyệt (AD-23)" variant="secondary" onPress={() => router.push('/admin/pending-accounts')} />
            <Button label="Vai trò (AD-27)" variant="secondary" onPress={() => router.push('/admin/roles' as Href)} />
            <Button
              label="Ma trận quyền · Bác sĩ điều trị (AD-28)"
              variant="secondary"
              onPress={() => router.push({ pathname: '/admin/roles/[id]', params: { id: 'treating-doctor' } })}
            />
            <Button label="Nhập CSV (AD-29)" variant="secondary" onPress={() => router.push('/admin/accounts/import')} />
            <Button label="Thêm bác sĩ · bước 2 (AD-22)" variant="secondary" onPress={() => router.push('/admin/accounts/new')} />
          </View>

          <View style={styles.group}>
            <ThemedText type="smallBold" themeColor="textSecondary">
              Template (cần phiên admin)
            </ThemedText>
            <Button label="Template (AD-30)" variant="secondary" onPress={() => router.push('/admin/templates')} />
            <Button label="Chi tiết template (AD-31)" variant="secondary" onPress={() => router.push(Routes.admin.template('chronic-record'))} />
            <Button
              label="Xem trước bộ câu hỏi BN (AD-32)"
              variant="secondary"
              onPress={() => router.push(Routes.admin.templatePreview('patient-questionnaire-chronic', 'v1.3'))}
            />
            <Button label="Xuất bản v2.2 (AD-33)" variant="secondary" onPress={() => router.push(Routes.admin.templatePublish('chronic-record'))} />
            <Button
              label="So sánh v2.1 → v2.2 (AD-35)"
              variant="secondary"
              onPress={() => router.push(Routes.admin.templateCompare('chronic-record', 'v2.1', 'v2.2'))}
            />
            <Button label="Danh mục đóng (AD-36)" variant="secondary" onPress={() => router.push(Routes.admin.catalog('tinh_trang_benh'))} />
            <Button label="Bản nháp · xung đột (AD-37)" variant="secondary" onPress={() => router.push(Routes.admin.templateDraft('chronic-record'))} />
            <Button label="Đặt lại xung đột giả" variant="secondary" onPress={() => resetDraftConflictMock()} />
          </View>

          <View style={styles.group}>
            <ThemedText type="smallBold" themeColor="textSecondary">
              Cấu hình & tuân thủ (cần phiên admin)
            </ThemedText>
            <Button label="Cấu hình & tuân thủ" variant="secondary" onPress={() => router.push(Routes.admin.config())} />
            <Button label="Quy tắc an toàn (AD-40)" variant="secondary" onPress={() => router.push(Routes.admin.rules())} />
            <Button label="Chi tiết TC4 (AD-41)" variant="secondary" onPress={() => router.push(Routes.admin.rule('tc4'))} />
            <Button label="Chạy thử TC4 (AD-42)" variant="secondary" onPress={() => router.push(Routes.admin.ruleTest('tc4'))} />
            <Button label="Ngưỡng endotype (AD-43)" variant="secondary" onPress={() => router.push(Routes.admin.endotype())} />
            <Button label="Kết nối HIS (AD-60)" variant="secondary" onPress={() => router.push(Routes.admin.his())} />
            <Button label="Đồng bộ thủ công (AD-61)" variant="secondary" onPress={() => router.push(Routes.admin.hisSync())} />
            <Button label="Log đồng bộ (AD-62)" variant="secondary" onPress={() => router.push(Routes.admin.hisLog())} />
            <Button label="Tua nhanh đồng bộ giả (+60 giây)" variant="secondary" onPress={() => advanceHisSyncForDev(60000)} />
            <Button label="Đặt lại dữ liệu HIS giả" variant="secondary" onPress={() => resetHisMock()} />
            <Button label="Xuất dataset (AD-63)" variant="secondary" onPress={() => router.push(Routes.admin.dataExport())} />
            <Button label="Chặn xuất do PII (AD-64)" variant="secondary" onPress={() => router.push(Routes.admin.dataExportBlocked())} />
            <Button label="Yêu cầu xoá dữ liệu (AD-65)" variant="secondary" onPress={() => router.push(Routes.admin.deletionRequest())} />
            <Button label="Báo cáo định kỳ (AD-66)" variant="secondary" onPress={() => router.push(Routes.admin.complianceReports())} />
            <ThemedText type="small">Quét PII giả: {piiScenario === 'pii' ? 'đang bật (3 phát hiện)' : 'tắt'}</ThemedText>
            <Button label="Giả lập phát hiện PII" variant="secondary" onPress={() => choosePiiScenario('pii')} />
            <Button label="Bỏ giả lập PII" variant="secondary" onPress={() => choosePiiScenario('clean')} />
            <Button
              label="Đặt lại dữ liệu xuất giả"
              variant="secondary"
              onPress={() => {
                resetExportMock();
                setPiiScenario(getExportPiiScenario());
                setAuditorNotices(null);
              }}
            />
            <ThemedText type="small">Thông báo Auditor: {auditorNotices ?? '—'}</ThemedText>
            <Button label="Làm mới" variant="secondary" onPress={() => void refreshAuditorNotices()} />
          </View>

          <View style={styles.group}>
            <ThemedText type="smallBold" themeColor="textSecondary">
              Trạng thái dùng chung: AD-71
            </ThemedText>
            <AdminEmptyState title="Không có tài khoản chờ duyệt" message="Đăng ký mới của bác sĩ sẽ hiện ở đây." />
            <AdminLoadError title="Không tải được danh sách" attempts={3} onRetry={() => setRetryTaps((count) => count + 1)} />
            <ThemedText type="small">Đã bấm Thử lại: {retryTaps} lần</ThemedText>
          </View>

          <View style={styles.group}>
            <ThemedText type="smallBold" themeColor="textSecondary">
              Trạng thái dùng chung: AD-72 (mẫu tĩnh)
            </ThemedText>
            <OperationStatusRow phase="running" detail="Khoá tài khoản bs.minh" />
            <OperationStatusRow phase="success" detail="Đặt lại mật khẩu BS. An · 09:42" />
            <OperationStatusRow phase="error" detail="Gán vai trò Trưởng khoa" attempt={2} maxAttempts={3} onRetry={() => undefined} />
          </View>

          <View style={styles.group}>
            <ThemedText type="smallBold" themeColor="textSecondary">
              AD-72 chạy thật (theo kịch bản: chọn fail để thử lại tới lần 3/3)
            </ThemedText>
            <Button label="Chạy thao tác giả" variant="secondary" onPress={() => operation.run()} />
            <Button label="Đặt lại" variant="secondary" onPress={operation.reset} />
            <OperationStatus operation={operation} detail="Thao tác giả" />
          </View>
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: Spacing.three,
    gap: Spacing.four,
  },
  group: {
    gap: Spacing.two,
  },
});
