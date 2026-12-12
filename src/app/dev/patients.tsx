import { Redirect, useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  getPatientsScenario,
  resetPatientsMock,
  setPatientsScenario,
  type PatientsScenario,
} from '@/doctor/api/patients';
import { ThemedText } from '@/shared/components/themed-text';
import { ThemedView } from '@/shared/components/themed-view';
import { Button } from '@/shared/components/ui/button';
import { Spacing } from '@/shared/constants/theme';

const SCENARIOS: { id: PatientsScenario; label: string; hint: string }[] = [
  { id: 'normal', label: 'Bình thường', hint: '7 bệnh nhân, trong đó hai người trùng tên Nguyễn Thị Lan' },
  { id: 'error', label: 'Lỗi 503', hint: 'searchPatients và getPatient ném lỗi 503 kèm trace' },
];

/** Dev-only entry to the patients mock scenarios. Not part of the product. */
export default function PatientsDevScreen() {
  const router = useRouter();
  const [scenario, setScenario] = useState<PatientsScenario>(getPatientsScenario());

  function handleSelect(next: PatientsScenario) {
    setPatientsScenario(next);
    setScenario(next);
  }

  function handleReset() {
    resetPatientsMock();
    setScenario(getPatientsScenario());
  }

  if (!__DEV__) {
    return <Redirect href="/" />;
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.container}>
        <ScrollView contentContainerStyle={styles.content}>
          <ThemedText type="subtitle">Bệnh nhân (mock)</ThemedText>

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
              label="Tiếp nhận bệnh nhân mới (BS-22)"
              variant="secondary"
              onPress={() => router.push('/patient/new')}
            />
            <Button
              label="Hồ sơ bệnh nhân (BS-23)"
              variant="secondary"
              onPress={() => router.push({ pathname: '/patient/[id]', params: { id: 'p-123' } })}
            />
            <Button
              label="Lịch sử UAS7 (BS-24)"
              variant="secondary"
              onPress={() => router.push({ pathname: '/patient/[id]/uas7', params: { id: 'p-123' } })}
            />
            <Button
              label="Tổn thương và ảnh (BS-25)"
              variant="secondary"
              onPress={() => router.push({ pathname: '/patient/[id]/lesions', params: { id: 'p-123' } })}
            />
          </View>

          <View style={styles.group}>
            <Button label="Đặt lại dữ liệu mock" variant="secondary" onPress={handleReset} />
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
