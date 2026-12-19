import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import { AdminMenuRow } from '@/admin/components/admin-menu-row';
import { AdminScreenHeader } from '@/admin/components/screen-header';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { ThemedText } from '@/shared/components/themed-text';
import { Routes } from '@/routes';
import { mockOnlyScreen } from '@/admin/logic/mock-only';

/**
 * Hub of the admin-config phase: the one entry to the configuration and compliance screens (AD-40 to AD-66).
 * ASSUMPTION [Inference]: the design draws no way to reach them, so this screen and the "Cấu hình & tuân thủ" row on AD-70 are
 * the agent's. Needs designer sign-off: the title, the group titles and where the screens are listed.
 * Later plans of admin-config add their groups here and leave the rows of this plan alone.
 */
function AdminConfigScreen() {
  const router = useRouter();

  return (
    <AuthBackground>
      {/* Needs designer sign-off: the title is the agent's wording. */}
      <AdminScreenHeader title="Cấu hình & tuân thủ" onBack={() => router.back()} />
      <ScrollView contentContainerStyle={styles.content}>
        <View>
          {/* Small upper-case group title, as "BẬT THEO CƠ SỞ" of AD-41. */}
          <ThemedText accessibilityRole="header" themeColor="inkTertiary" style={styles.group}>
            AN TOÀN LÂM SÀNG
          </ThemedText>
          <AdminMenuRow icon="SafetyCertificateOutlined" label="Quy tắc an toàn phản vệ" onPress={() => router.push(Routes.admin.rules())} />
          <AdminMenuRow icon="ExperimentOutlined" label="Ngưỡng endotype CSU" onPress={() => router.push(Routes.admin.endotype())} />
        </View>
        <View>
          {/* Needs designer sign-off: the group title and both rows are the agent's wording (admin-config-02). */}
          <ThemedText accessibilityRole="header" themeColor="inkTertiary" style={styles.group}>
            HIS
          </ThemedText>
          <AdminMenuRow icon="SyncOutlined" label="Kết nối HIS" onPress={() => router.push(Routes.admin.his())} />
          <AdminMenuRow icon="HistoryOutlined" label="Log đồng bộ & xung đột" onPress={() => router.push(Routes.admin.hisLog())} />
        </View>
        <View>
          {/* Needs designer sign-off: the group title and the three rows are the agent's wording (admin-config-03). */}
          <ThemedText accessibilityRole="header" themeColor="inkTertiary" style={styles.group}>
            XUẤT DỮ LIỆU & TUÂN THỦ
          </ThemedText>
          <AdminMenuRow icon="ExportOutlined" label="Xuất dataset nghiên cứu" onPress={() => router.push(Routes.admin.dataExport())} />
          <AdminMenuRow icon="DeleteOutlined" label="Yêu cầu xoá dữ liệu" onPress={() => router.push(Routes.admin.deletionRequest())} />
          <AdminMenuRow icon="FilePdfOutlined" label="Báo cáo định kỳ" onPress={() => router.push(Routes.admin.complianceReports())} />
        </View>
      </ScrollView>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 16,
    paddingTop: 6,
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  group: {
    fontSize: 12,
    fontWeight: 600,
    letterSpacing: 0.8,
  },
});

export default mockOnlyScreen(AdminConfigScreen, 'Cấu hình & tuân thủ');
