import { Redirect, useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  getAttachmentsScenario,
  resetAttachmentsMock,
  setAttachmentsScenario,
  type AttachmentsScenario,
} from '@/doctor/api/attachments';
import { ThemedText } from '@/shared/components/themed-text';
import { ThemedView } from '@/shared/components/themed-view';
import { Button } from '@/shared/components/ui/button';
import { Spacing } from '@/shared/constants/theme';

const SCENARIOS: { id: AttachmentsScenario; label: string; hint: string }[] = [
  {
    id: 'normal',
    label: 'Bình thường',
    hint: 'HS-2026-00412: 4 chỉ định (2 có kết quả), 5 chỉ số HIS, 6 ảnh (4 xong, 1 đang tải 64%, 1 lỗi lần 3/3)',
  },
  { id: 'error', label: 'Lỗi 503', hint: 'Mọi hàm của attachments.ts ném lỗi 503 kèm trace (nút Thử lại)' },
  { id: 'uploadError', label: 'Lỗi tải ảnh lên', hint: 'Chỉ tải ảnh lên và Thử lại thất bại ở 64% (503, "Lỗi mạng")' },
];

/** Dev-only entry to the lab and photo mock scenarios. Not part of the product. */
export default function AttachmentsDevScreen() {
  const router = useRouter();
  const [scenario, setScenario] = useState<AttachmentsScenario>(getAttachmentsScenario());

  function handleSelect(next: AttachmentsScenario) {
    setAttachmentsScenario(next);
    setScenario(next);
  }

  function handleReset() {
    resetAttachmentsMock();
    setScenario(getAttachmentsScenario());
  }

  if (!__DEV__) {
    return <Redirect href="/" />;
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.container}>
        <ScrollView contentContainerStyle={styles.content}>
          <ThemedText type="subtitle">Xét nghiệm và ảnh (mock)</ThemedText>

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
            <Button
              label="Chỉ định xét nghiệm (BS-37)"
              variant="secondary"
              onPress={() => router.push({ pathname: '/record/[id]/lab-order', params: { id: 'HS-2026-00412' } })}
            />
            <Button
              label="Kết quả xét nghiệm (BS-38)"
              variant="secondary"
              onPress={() => router.push({ pathname: '/record/[id]/lab-results', params: { id: 'HS-2026-00412' } })}
            />
            <Button
              label="Ảnh của bệnh án (BS-39)"
              variant="secondary"
              onPress={() => router.push({ pathname: '/record/[id]/photos', params: { id: 'HS-2026-00412' } })}
            />
            <Button
              label="Chi tiết ảnh (BS-40)"
              variant="secondary"
              onPress={() =>
                router.push({ pathname: '/record/[id]/photos/[photoId]', params: { id: 'HS-2026-00412', photoId: 'ph-1' } })
              }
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
