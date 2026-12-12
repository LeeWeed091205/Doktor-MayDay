import { Redirect, useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getProfileScenario, resetProfileMock, setProfileScenario, type ProfileScenario } from '@/doctor/api/profile';
import { ThemedText } from '@/shared/components/themed-text';
import { ThemedView } from '@/shared/components/themed-view';
import { Button } from '@/shared/components/ui/button';
import { Spacing } from '@/shared/constants/theme';

const SCENARIOS: { id: ProfileScenario; label: string; hint: string }[] = [
  { id: 'normal', label: 'Bình thường', hint: 'Hồ sơ, 6 công tắc và 4 mẫu bệnh án; mật khẩu hiện tại đúng là Demo@2026' },
  { id: 'error', label: 'Lỗi 503', hint: 'Mọi hàm của profile.ts ném lỗi 503 kèm trace (nút Thử lại)' },
];

/** Dev-only entry to the profile mock scenarios. Not part of the product. */
export default function ProfileDevScreen() {
  const router = useRouter();
  const [scenario, setScenario] = useState<ProfileScenario>(getProfileScenario());

  function handleSelect(next: ProfileScenario) {
    setProfileScenario(next);
    setScenario(next);
  }

  function handleReset() {
    resetProfileMock();
    setScenario(getProfileScenario());
  }

  if (!__DEV__) {
    return <Redirect href="/" />;
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.container}>
        <ScrollView contentContainerStyle={styles.content}>
          <ThemedText type="subtitle">Cá nhân (mock)</ThemedText>

          <View style={styles.group}>
            <ThemedText type="smallBold" themeColor="textSecondary">
              Kịch bản đang chọn: {SCENARIOS.find((item) => item.id === scenario)?.label}
            </ThemedText>
            {SCENARIOS.map((item) => (
              <View key={item.id} style={styles.option}>
                <Button
                  label={item.label}
                  variant={item.id === scenario ? 'primary' : 'secondary'}
                  onPress={() => handleSelect(item.id)}
                />
                <ThemedText type="small" themeColor="textSecondary">
                  {item.hint}
                </ThemedText>
              </View>
            ))}
          </View>

          <View style={styles.group}>
            <Button label="Đặt lại dữ liệu mock" variant="secondary" onPress={handleReset} />
            <Button label="Mở tab Cá nhân" variant="secondary" onPress={() => router.push('/profile')} />
            <Button label="Đổi mật khẩu (BS-61)" variant="secondary" onPress={() => router.push('/account/password')} />
            <Button label="Cài đặt thông báo (BS-62)" variant="secondary" onPress={() => router.push('/account/notifications')} />
            <Button label="Mẫu bệnh án (BS-64)" variant="secondary" onPress={() => router.push('/account/templates')} />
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
  option: {
    gap: Spacing.one,
  },
});
