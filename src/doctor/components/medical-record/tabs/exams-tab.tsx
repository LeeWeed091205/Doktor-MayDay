import { StyleSheet, View } from 'react-native';

import { recordCode, type MedicalRecordDetail } from '@/doctor/api/medical-records';
import { ThemedText } from '@/shared/components/themed-text';

type ExamsTabProps = {
  record: MedicalRecordDetail;
};

// TODO(3.5, làn K): danh sách phiên khám (D5) của hồ sơ, tạo phiên và mở tổng quan phiên (D6). This file belongs to the
// exams lane: fill it in here, the D3 screen already shows it and passes the record.
export function ExamsTab({ record }: ExamsTabProps) {
  return (
    <View style={styles.tab}>
      <ThemedText themeColor="inkSecondary" style={styles.note}>
        Phiên khám của hồ sơ {recordCode(record.id)} sẽ hiện ở đây.
      </ThemedText>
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
