import { Redirect, useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  getNotificationsScenario,
  resetNotificationsMock,
  setNotificationsScenario,
  type NotificationsScenario,
} from '@/doctor/api/notifications';
import { ThemedText } from '@/shared/components/themed-text';
import { ThemedView } from '@/shared/components/themed-view';
import { Button } from '@/shared/components/ui/button';
import { Spacing } from '@/shared/constants/theme';

const SCENARIOS: { id: NotificationsScenario; label: string; hint: string }[] = [
  { id: 'normal', label: 'Bình thường', hint: '5 thông báo: 1 khẩn chưa xem, 1 cần xem, 3 thông tin' },
  { id: 'error', label: 'Lỗi 503', hint: 'listNotifications và getNotification ném lỗi 503 kèm trace (nút Thử lại)' },
  { id: 'empty', label: 'Hộp thư trống', hint: 'listNotifications trả danh sách rỗng' },
];

/** Dev-only entry to the notification mock scenarios. Not part of the product. */
export default function NotificationsDevScreen() {
  const router = useRouter();
  const [scenario, setScenario] = useState<NotificationsScenario>(getNotificationsScenario());

  function handleSelect(next: NotificationsScenario) {
    setNotificationsScenario(next);
    setScenario(next);
  }

  function handleReset() {
    resetNotificationsMock();
    setScenario(getNotificationsScenario());
  }

  if (!__DEV__) {
    return <Redirect href="/" />;
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.container}>
        <ScrollView contentContainerStyle={styles.content}>
          <ThemedText type="subtitle">Thông báo (mock)</ThemedText>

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
            <Button label="Mở tab Thông báo" variant="secondary" onPress={() => router.push('/notifications')} />
            <Button
              label="Chi tiết cảnh báo khẩn (BS-51)"
              variant="secondary"
              onPress={() => router.push({ pathname: '/notification/[id]', params: { id: 'nt-001' } })}
            />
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
