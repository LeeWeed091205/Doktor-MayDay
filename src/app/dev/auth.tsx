import { Redirect, useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  checkSession,
  MOCK_ACCOUNT,
  MOCK_LOCKED_EMAIL,
  MOCK_OFFLINE_EMAIL,
  MOCK_RESET_CODE,
  simulateSessionExpiry,
} from '@/doctor/api/auth';
import { ApiError } from '@/shared/api/client';
import { ThemedText } from '@/shared/components/themed-text';
import { ThemedView } from '@/shared/components/themed-view';
import { Button } from '@/shared/components/ui/button';
import { Spacing } from '@/shared/constants/theme';

/** Dev-only entry to the auth screens and their mock scenarios. Not part of the product. */
export default function AuthDevScreen() {
  const router = useRouter();

  async function handleSimulate401() {
    simulateSessionExpiry();
    try {
      await checkSession();
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        // 09:38 is the draft time shown in the design (BS-05).
        router.push({ pathname: '/session-expired', params: { draftSavedAt: '09:38' } });
      }
    }
  }

  if (!__DEV__) {
    return <Redirect href="/" />;
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.container}>
        <ScrollView contentContainerStyle={styles.content}>
          <ThemedText type="subtitle">Màn xác thực</ThemedText>

          <View style={styles.group}>
            <Button label="Đăng nhập (BS-01)" variant="secondary" onPress={() => router.push('/login')} />
            <Button
              label="Quên mật khẩu (BS-02)"
              variant="secondary"
              onPress={() => router.push('/forgot-password')}
            />
            <Button label="Giả lập 401, có giờ nháp (BS-05)" variant="secondary" onPress={handleSimulate401} />
            <Button
              label="Phiên hết hạn, không có giờ nháp (BS-05)"
              variant="secondary"
              onPress={() => router.push('/session-expired')}
            />
            <Button
              label="Đăng nhập trên thiết bị khác (BS-05)"
              variant="secondary"
              onPress={() => router.push({ pathname: '/session-expired', params: { reason: 'replaced' } })}
            />
          </View>

          <View style={styles.group}>
            <ThemedText type="smallBold" themeColor="textSecondary">
              Kịch bản mock đăng nhập
            </ThemedText>
            <ThemedText type="small">
              Thành công: {MOCK_ACCOUNT.email} / {MOCK_ACCOUNT.password}
            </ThemedText>
            <ThemedText type="small">Mất mạng: {MOCK_OFFLINE_EMAIL}</ThemedText>
            <ThemedText type="small">Tài khoản bị khoá: {MOCK_LOCKED_EMAIL}</ThemedText>
            <ThemedText type="small">Thông tin khác: sai mật khẩu, luôn báo còn 3 lần</ThemedText>
          </View>

          <View style={styles.group}>
            <ThemedText type="smallBold" themeColor="textSecondary">
              Kịch bản mock quên mật khẩu
            </ThemedText>
            <ThemedText type="small">Mã xác thực đúng: {MOCK_RESET_CODE} (mã khác báo sai)</ThemedText>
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
