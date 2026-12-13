import { StyleSheet, View } from 'react-native';

import {
  RECORD_SECTION_LABEL,
  recordSections,
  sectionHasData,
  type MedicalRecordDetail,
  type RecordSectionKey,
} from '@/doctor/api/medical-records';
import { MenuRow } from '@/doctor/components/profile/menu-row';
import { ThemedText } from '@/shared/components/themed-text';

type ClinicalTabProps = {
  record: MedicalRecordDetail;
  /** Opens D4 on one part. */
  onOpen: (section: RecordSectionKey) => void;
};

/**
 * D3 "Bệnh án lâm sàng": the parts of D4 for the record's type (CAP or MAN), each marked filled in or not. A part opens
 * the D4 form, where each part is saved on its own.
 */
export function ClinicalTab({ record, onOpen }: ClinicalTabProps) {
  return (
    <View style={styles.tab}>
      <ThemedText themeColor="inkSecondary" style={styles.note}>
        Mỗi phần lưu riêng. Bấm vào một phần để nhập hoặc sửa.
      </ThemedText>
      <View>
        {recordSections(record.type).map((section) => (
          <MenuRow
            key={section}
            icon={sectionHasData(record.sections[section]) ? 'CheckCircleOutlined' : 'FormOutlined'}
            label={RECORD_SECTION_LABEL[section]}
            hint={sectionHasData(record.sections[section]) ? 'Đã nhập' : 'Chưa nhập'}
            onPress={() => onOpen(section)}
          />
        ))}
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
