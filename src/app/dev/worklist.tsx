import { Redirect, useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  getWorklistScenario,
  resetWorklistMock,
  setWorklistScenario,
  type WorklistScenario,
} from '@/doctor/api/worklist';
import { ThemedText } from '@/shared/components/themed-text';
import { ThemedView } from '@/shared/components/themed-view';
import { Button } from '@/shared/components/ui/button';
import { Spacing } from '@/shared/constants/theme';

const SCENARIOS: { id: WorklistScenario; label: string; hint: string }[] = [
  { id: 'normal', label: 'Bình thường', hint: '8 hồ sơ: 3 chờ nhận, 5 đang xử lý' },
  { id: 'empty', label: 'Danh sách trống (BS-10b)', hint: 'getWorklist trả 0 hồ sơ' },
  { id: 'error', label: 'Lỗi tải 503 (BS-10b)', hint: 'getWorklist ném lỗi 503 kèm trace và giờ đồng bộ' },
  { id: 'conflict', label: 'Xung đột nhận hồ sơ (BS-13)', hint: 'acceptWorklistItem ném lỗi 409' },
];

/** Dev-only entry to the worklist mock scenarios. Not part of the product. */
export default function WorklistDevScreen() {
  const router = useRouter();
  const [scenario, setScenario] = useState<WorklistScenario>(getWorklistScenario());

  function handleSelect(next: WorklistScenario) {
    setWorklistScenario(next);
    setScenario(next);
  }

  function handleReset() {
    resetWorklistMock();
    setScenario(getWorklistScenario());
  }

  if (!__DEV__) {
    return <Redirect href="/" />;
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.container}>
        <ScrollView contentContainerStyle={styles.content}>
          <ThemedText type="subtitle">Việc cần làm (mock)</ThemedText>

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
            <ThemedText type="smallBold" themeColor="textSecondary">
              Mở thẳng một màn (hồ sơ Trần Thị Bình, đang chờ nhận)
            </ThemedText>
            <Button
              label="Chi tiết hồ sơ (BS-11)"
              variant="secondary"
              onPress={() => router.push({ pathname: '/worklist/[id]', params: { id: '1' } })}
            />
            <Button
              label="Xác nhận nhận hồ sơ (BS-12)"
              variant="secondary"
              onPress={() => router.push({ pathname: '/worklist/[id]/accept', params: { id: '1' } })}
            />
            <Button
              label="Xung đột nhận hồ sơ (BS-13)"
              variant="secondary"
              onPress={() =>
                router.push({
                  pathname: '/worklist/[id]/conflict',
                  params: { id: '1', resolvedBy: 'BS. Lê Minh Hà', resolvedAt: '09:12' },
                })
              }
            />
          </View>

          <View style={styles.group}>
            <Button label="Đặt lại dữ liệu mock" variant="secondary" onPress={handleReset} />
            <Button label="Mở tab Việc cần làm" variant="secondary" onPress={() => router.push('/')} />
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
