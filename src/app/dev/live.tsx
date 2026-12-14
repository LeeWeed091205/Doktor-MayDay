import { Redirect, useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getRealApiBaseUrl } from '@/shared/api/config';
import { apiRequest, isRealApiEnabled } from '@/shared/api/http';
import { clearSession, saveSession } from '@/shared/auth/session';
import { ThemedText } from '@/shared/components/themed-text';
import { ThemedView } from '@/shared/components/themed-view';
import { Button } from '@/shared/components/ui/button';
import { Spacing } from '@/shared/constants/theme';

type LoginData = { access_token: string; user?: { full_name?: string } };

/**
 * Dev-only: gets a real token from the backend with the accounts its seeder creates, so the screens wired to `/api/v1` can be
 * tried before the real sign-in is connected (that is someone else's work). It does not touch the sign-in modules.
 * Seeded accounts [Unverified for anything but these two]: admin 0900000001 / Admin@123, patient 0912345678 / Patient@123.
 */
export default function LiveDevScreen() {
  if (!__DEV__) {
    return <Redirect href="/" />;
  }
  return <LiveDevContent />;
}

function LiveDevContent() {
  const router = useRouter();
  const [message, setMessage] = useState('Chưa đăng nhập.');

  async function signIn(role: 'admin' | 'patient', identifier: string, password: string) {
    setMessage('Đang đăng nhập...');
    try {
      const data = await apiRequest<LoginData>('/auth/login', {
        method: 'POST',
        body: { login_identifier: identifier, password },
        anonymous: true,
      });
      const name = data.user?.full_name ?? '';
      await saveSession(
        role === 'admin'
          ? { token: data.access_token, doctorName: '', role: 'admin', adminName: name }
          : { token: data.access_token, doctorName: '', role: 'patient', patientName: name },
        false
      );
      setMessage(`Đã đăng nhập ${role}: ${name}. Mở tab Cá nhân để xem hồ sơ thật.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Lỗi không xác định.');
    }
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.container}>
        <ScrollView contentContainerStyle={styles.content}>
          <ThemedText type="subtitle">API thật: đăng nhập thử</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Máy chủ: {isRealApiEnabled() ? getRealApiBaseUrl() : 'chưa đặt EXPO_PUBLIC_API_TARGET (dùng dữ liệu giả)'}
          </ThemedText>
          <ThemedText>{message}</ThemedText>
          <Button label="Đăng nhập admin (seed)" onPress={() => signIn('admin', '0900000001', 'Admin@123')} />
          <Button label="Đăng nhập bệnh nhân (seed)" onPress={() => signIn('patient', '0912345678', 'Patient@123')} />
          <Button label="Vào app admin" variant="secondary" onPress={() => router.replace('/admin/overview')} />
          <Button label="Vào app bệnh nhân" variant="secondary" onPress={() => router.replace('/today')} />
          <Button label="Xóa phiên" variant="secondary" onPress={() => void clearSession().then(() => setMessage('Đã xóa phiên.'))} />
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { gap: Spacing.three, padding: Spacing.four },
});
