import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import { useAdminResource } from '@/admin/logic/use-admin-resource';
import { getAdminSecurity } from '@/admin/api/profile';
import { DetailField } from '@/admin/components/detail-field';
import { AdminScreenHeader } from '@/admin/components/screen-header';
import { AdminResourceView } from '@/admin/components/states';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';
import { mockOnlyScreen } from '@/admin/logic/mock-only';

/**
 * AD-05 "Bảo mật & 2FA": how this account is protected. The design draws no cell for it (the index lists it), so this is the
 * agent's layout, built from the detail card of AD-51 and the note of AD-26. Read-only. Needs designer sign-off: the layout, the
 * labels and the lack of a "change method" or "change password" action.
 */
function AdminSecurityScreen() {
  const router = useRouter();
  const resource = useAdminResource(getAdminSecurity);

  return (
    <AuthBackground>
      <AdminScreenHeader title="Bảo mật & 2FA" onBack={() => router.back()} />
      <ScrollView contentContainerStyle={styles.content}>
        <AdminResourceView resource={resource} emptyTitle="" errorTitle="Không tải được thông tin bảo mật">
          {(security) => (
            <>
              <View style={styles.card}>
                <DetailField label="Xác thực 2 bước" value={security.required ? 'Bắt buộc' : 'Tắt'} />
                <DetailField label="Phương thức" value={security.method} />
                <DetailField label="Lần xác thực gần nhất" value={security.lastVerified} />
                <DetailField label="Đổi mật khẩu lần cuối" value={security.passwordChanged} />
              </View>
              <View accessible style={styles.note}>
                <View style={styles.noteIcon}>
                  <AntIcon name="SafetyCertificateOutlined" size={16} color={Colors.primary} />
                </View>
                <ThemedText style={styles.noteText}>
                  Tài khoản quản trị bắt buộc xác thực 2 bước. Mọi thao tác đều được ghi nhật ký.
                </ThemedText>
              </View>
            </>
          )}
        </AdminResourceView>
      </ScrollView>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 12,
    paddingTop: 6,
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  card: {
    paddingVertical: 4,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: Colors.placeholderFill,
  },
  note: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: Colors.primarySoft,
  },
  noteIcon: {
    paddingTop: 2,
  },
  noteText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 400,
  },
});

export default mockOnlyScreen(AdminSecurityScreen, 'Bảo mật & 2FA');
