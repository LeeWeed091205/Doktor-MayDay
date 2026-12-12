import { Redirect, useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { resetRecordsMock } from '@/doctor/api/records';
import { getSyncScenario, resetSyncMock, setSyncScenario, type SyncScenario } from '@/doctor/api/sync';
import { ThemedText } from '@/shared/components/themed-text';
import { ThemedView } from '@/shared/components/themed-view';
import { Button } from '@/shared/components/ui/button';
import { Spacing } from '@/shared/constants/theme';

const SCENARIOS: { id: SyncScenario; label: string; hint: string }[] = [
  {
    id: 'normal',
    label: 'Bình thường',
    hint: 'HS-2026-00412: 2 xung đột (B2 khởi phát 14 tuần / 12 tuần, B4 huyết áp 125/80 / 120/80), 14 trường đã đồng bộ',
  },
  { id: 'error', label: 'Lỗi 503', hint: 'getSyncConflicts và resolveSyncConflicts ném lỗi 503 kèm trace (nút Thử lại)' },
];

/** Dev-only entry to the sync conflict mock scenarios. Not part of the product. */
export default function SyncDevScreen() {
  const router = useRouter();
  const [scenario, setScenario] = useState<SyncScenario>(getSyncScenario());

  function handleSelect(next: SyncScenario) {
    setSyncScenario(next);
    setScenario(next);
  }

  // The conflicts and the sample record are reset together: saving a choice writes into the record (12 weeks, 120/80).
  function handleReset() {
    resetSyncMock();
    resetRecordsMock();
    setScenario(getSyncScenario());
  }

  if (!__DEV__) {
    return <Redirect href="/" />;
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.container}>
        <ScrollView contentContainerStyle={styles.content}>
          <ThemedText type="subtitle">Xung đột đồng bộ (mock)</ThemedText>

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
            <Button label="Đặt lại xung đột và bệnh án mock" variant="secondary" onPress={handleReset} />
            <Button
              label="Xung đột đồng bộ (BS-44)"
              variant="secondary"
              onPress={() => router.push({ pathname: '/record/[id]/sync-conflict', params: { id: 'HS-2026-00412' } })}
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
