import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AdminMenuRow } from '@/admin/components/admin-menu-row';
import { AdminInfoNote } from '@/admin/components/doctor-form';
import { Routes } from '@/routes';
import { getApiBaseUrl } from '@/shared/api/client';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { ThemedText } from '@/shared/components/themed-text';

/**
 * Tab "Hệ thống": the entry to the screens that manage the backend's data (tasks 2.1, 5.1, 5.2, 5.3, 5.4). The design draws no
 * such hub; the old one (`/admin/config`) lists mock-only screens, so these rows live here. Without the backend only "Vai trò"
 * works (its mock), and the other rows are hidden.
 */
export default function AdminSystemScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const live = Boolean(getApiBaseUrl());

  return (
    <AuthBackground>
      <View style={[styles.header, { marginTop: insets.top }]}>
        <ThemedText accessibilityRole="header" numberOfLines={1} style={styles.title}>
          Hệ thống
        </ThemedText>
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <View>
          <ThemedText accessibilityRole="header" themeColor="inkTertiary" style={styles.group}>
            PHÂN QUYỀN
          </ThemedText>
          <AdminMenuRow
            icon="SafetyCertificateOutlined"
            label="Vai trò & quyền của vai trò"
            onPress={() => router.push(Routes.admin.roles())}
          />
          {live ? (
            <AdminMenuRow
              icon="KeyOutlined"
              label="Danh sách quyền"
              hint="Sửa nhóm và mô tả"
              onPress={() => router.push(Routes.admin.rbacPermissions())}
            />
          ) : null}
        </View>

        {live ? (
          <View>
            <ThemedText accessibilityRole="header" themeColor="inkTertiary" style={styles.group}>
              HỒ SƠ NGƯỜI
            </ThemedText>
            <AdminMenuRow
              icon="IdcardOutlined"
              label="Người"
              hint="Thông tin cá nhân gốc"
              onPress={() => router.push(Routes.admin.persons())}
            />
            <AdminMenuRow
              icon="BankOutlined"
              label="Nhân viên"
              hint="Người làm việc tại chi nhánh"
              onPress={() => router.push(Routes.admin.staff())}
            />
          </View>
        ) : null}

        {live ? (
          <View>
            <ThemedText accessibilityRole="header" themeColor="inkTertiary" style={styles.group}>
              DỮ LIỆU DÙNG CHUNG
            </ThemedText>
            <AdminMenuRow
              icon="MedicineBoxOutlined"
              label="Danh mục y khoa"
              hint="Thuốc · nghiệm pháp · sẩn phù"
              onPress={() => router.push(Routes.admin.medicalCatalogs())}
            />
            <AdminMenuRow
              icon="BankOutlined"
              label="Chi nhánh & phòng khám"
              hint="Nơi làm việc và phòng khám của phiên khám"
              onPress={() => router.push(Routes.admin.branches())}
            />
          </View>
        ) : null}

        {live ? (
          <View>
            <ThemedText accessibilityRole="header" themeColor="inkTertiary" style={styles.group}>
              GIÁM SÁT
            </ThemedText>
            <AdminMenuRow
              icon="AuditOutlined"
              label="Nhật ký hệ thống"
              hint="Request gửi tới máy chủ · lỗi gần đây"
              onPress={() => router.push(Routes.admin.logs())}
            />
          </View>
        ) : (
          <AdminInfoNote text="Các mục quản lý dữ liệu (người, nhân viên, danh mục y khoa, chi nhánh, quyền, nhật ký) chỉ hiện khi ứng dụng nối với backend." />
        )}
      </ScrollView>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  header: {
    height: 58,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 8,
    paddingRight: 16,
  },
  title: {
    flex: 1,
    marginLeft: 12,
    fontSize: 18,
    lineHeight: 24,
    fontWeight: 600,
  },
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
