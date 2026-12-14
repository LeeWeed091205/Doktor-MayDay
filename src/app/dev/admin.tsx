import { Redirect, useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ADMIN_MOCK_ACCOUNT, ADMIN_MOCK_LOCKED_USERNAME, ADMIN_MOCK_OFFLINE_USERNAME, MOCK_ADMIN_TWO_FACTOR_CODE } from '@/admin/api/auth';
import { getAdminScenario, setAdminScenario, type AdminScenario } from '@/admin/api/scenario';
import { clearSession, saveSession } from '@/shared/auth/session';
import { ThemedText } from '@/shared/components/themed-text';
import { ThemedView } from '@/shared/components/themed-view';
import { Button } from '@/shared/components/ui/button';
import { Spacing } from '@/shared/constants/theme';
import { Routes } from '@/routes';

/** Dev-only entry to the admin screens and their mock scenarios. Not part of the product. */
export default function AdminDevScreen() {
  const router = useRouter();
  const [scenario, setScenario] = useState<AdminScenario>(getAdminScenario());

  function chooseScenario(next: AdminScenario) {
    setAdminScenario(next);
    setScenario(next);
  }

  async function handleMockSession() {
    await saveSession({ token: 'mock-admin-token', doctorName: '', role: 'admin', adminName: 'Trần Thu Hà' }, false);
    router.push(Routes.admin.users);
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
          </View>

          <View style={styles.group}>
            <ThemedText type="smallBold" themeColor="textSecondary">
              Màn còn lại (cần phiên admin)
            </ThemedText>
            <Button label="Người dùng (AD-20)" variant="secondary" onPress={() => router.push(Routes.admin.users)} />
            <Button label="Bệnh nhân (AD-25)" variant="secondary" onPress={() => router.push(Routes.admin.patients)} />
            <Button label="Vai trò (AD-27)" variant="secondary" onPress={() => router.push(Routes.admin.roles())} />
            <Button label="Tạo tài khoản (AD-22)" variant="secondary" onPress={() => router.push(Routes.admin.newAccount)} />
            <Button label="Cá nhân (AD-70)" variant="secondary" onPress={() => router.push(Routes.admin.me)} />
          </View>
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { gap: Spacing.three, padding: Spacing.four },
  group: { gap: Spacing.two },
});
