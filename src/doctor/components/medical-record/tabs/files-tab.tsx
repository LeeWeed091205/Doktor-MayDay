import { StyleSheet, View } from 'react-native';

import { recordCode, type MedicalRecordDetail } from '@/doctor/api/medical-records';
import { ThemedText } from '@/shared/components/themed-text';

type FilesTabProps = {
  record: MedicalRecordDetail;
};

// TODO(3.9, làn K): tệp đính kèm của hồ sơ (D8). This file belongs to the exams lane: fill it in here, the D3 screen
// already shows it and passes the record.
export function FilesTab({ record }: FilesTabProps) {
  return (
    <View style={styles.tab}>
      <ThemedText themeColor="inkSecondary" style={styles.note}>
        Tệp đính kèm của hồ sơ {recordCode(record.id)} sẽ hiện ở đây.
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
