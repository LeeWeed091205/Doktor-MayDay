import { Redirect, useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getRecordsScenario, resetRecordsMock, setRecordsScenario, type RecordsScenario } from '@/doctor/api/records';
import { ThemedText } from '@/shared/components/themed-text';
import { ThemedView } from '@/shared/components/themed-view';
import { Button } from '@/shared/components/ui/button';
import { Spacing } from '@/shared/constants/theme';

const SCENARIOS: { id: RecordsScenario; label: string; hint: string }[] = [
  { id: 'normal', label: 'Bình thường', hint: '3 bệnh án: HS-2026-00412 đang điền, HS-2026-00301 và HS-2026-00188 đã hoàn tất' },
  { id: 'saveError', label: 'Lỗi lưu 503', hint: 'saveRecord ném lỗi 503 kèm trace (chip "Lỗi lưu · Thử lại")' },
];

/** Dev-only entry to the medical record mock scenarios. Not part of the product. */
export default function RecordsDevScreen() {
  const router = useRouter();
  const [scenario, setScenario] = useState<RecordsScenario>(getRecordsScenario());

  function handleSelect(next: RecordsScenario) {
    setRecordsScenario(next);
    setScenario(next);
  }

  function handleReset() {
    resetRecordsMock();
    setScenario(getRecordsScenario());
  }

  if (!__DEV__) {
    return <Redirect href="/" />;
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.container}>
        <ScrollView contentContainerStyle={styles.content}>
          <ThemedText type="subtitle">Bệnh án (mock)</ThemedText>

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
              Mở thẳng một màn (bệnh nhân Trần Thị Bình, BN-000123)
            </ThemedText>
            <Button
              label="Chọn mẫu bệnh án (BS-30)"
              variant="secondary"
              onPress={() => router.push({ pathname: '/record/new', params: { patientId: 'p-123' } })}
            />
            <Button
              label="Tổng quan bệnh án (BS-31)"
              variant="secondary"
              onPress={() => router.push({ pathname: '/record/[id]', params: { id: 'HS-2026-00412' } })}
            />
            <Button
              label="Hành chính (BS-32)"
              variant="secondary"
              onPress={() => router.push({ pathname: '/record/[id]/administrative', params: { id: 'HS-2026-00412' } })}
            />
            <Button
              label="Rà soát (BS-42)"
              variant="secondary"
              onPress={() => router.push({ pathname: '/record/[id]/review', params: { id: 'HS-2026-00412' } })}
            />
            <Button
              label="Hồ sơ đã hoàn tất, chỉ đọc (BS-43)"
              variant="secondary"
              onPress={() => router.push({ pathname: '/record/[id]/completed', params: { id: 'HS-2026-00301' } })}
            />
          </View>

          <View style={styles.group}>
            <Button label="Đặt lại dữ liệu mock" variant="secondary" onPress={handleReset} />
            <Button label="Mở tab Việc cần làm" variant="secondary" onPress={() => router.push('/')} />
            <Button label="Mở tab Bệnh nhân" variant="secondary" onPress={() => router.push('/patients')} />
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
