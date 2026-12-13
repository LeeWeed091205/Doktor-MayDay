import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import type { MedicalRecordDetail } from '@/doctor/api/medical-records';
import { MenuRow } from '@/doctor/components/profile/menu-row';
import { Routes } from '@/routes';
import { ThemedText } from '@/shared/components/themed-text';

type HomeTabProps = {
  record: MedicalRecordDetail;
};

/**
 * D3 "Diễn biến tại nhà": what the patient records at home, on the screens of the patient profile (D7). Task 3.8 moves
 * those screens to the backend.
 */
export function HomeTab({ record }: HomeTabProps) {
  const router = useRouter();
  return (
    <View style={styles.tab}>
      <ThemedText themeColor="inkSecondary" style={styles.note}>
        Bệnh nhân tự ghi ở nhà: điểm UAS7 hằng ngày và các đợt tổn thương da.
      </ThemedText>
      <View>
        <MenuRow
          icon="LineChartOutlined"
          label="Nhật ký UAS7"
          onPress={() => router.push(Routes.doctor.patientUas7(record.patientId))}
        />
        <MenuRow
          icon="PictureOutlined"
          label="Tổn thương da"
          onPress={() => router.push(Routes.doctor.patientLesions(record.patientId))}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tab: {
    gap: 8,
  },
  note: {
    fontSize: 14,
    lineHeight: 22,
  },
});
