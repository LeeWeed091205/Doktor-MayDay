import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  isRecordClosed,
  RECORD_SECTION_LABEL,
  recordSections,
  sectionHasData,
  type MedicalRecordDetail,
  type RecordSection,
  type RecordSectionKey,
} from '@/doctor/api/medical-records';
import { saveSection, sectionGroups } from '@/doctor/api/record-sections';
import { SectionForm } from '@/doctor/components/medical-record/section-form';
import { AccordionCard } from '@/doctor/components/records/accordion-card';
import type { AntIconName } from '@/shared/components/icons/ant-icon-paths';
import { ThemedText } from '@/shared/components/themed-text';

const SECTION_ICON: Record<RecordSectionKey, AntIconName> = {
  diagnosis: 'FileDoneOutlined',
  infectionStatus: 'ExperimentOutlined',
  previousEpisodes: 'HistoryOutlined',
  selfHistory: 'ProfileOutlined',
  allergyContext: 'WarningOutlined',
};

/** One colour for each part, so the cards read at a glance. */
const SECTION_TONE: Record<RecordSectionKey, 'purple' | 'primary' | 'cyan' | 'warning' | 'success'> = {
  diagnosis: 'purple',
  infectionStatus: 'cyan',
  previousEpisodes: 'primary',
  selfHistory: 'success',
  allergyContext: 'warning',
};

type ClinicalTabProps = {
  record: MedicalRecordDetail;
  /** A part was saved: the screen keeps the answer so the card shows "Đã nhập" without a reload. */
  onSaved: (section: RecordSectionKey, saved: RecordSection) => void;
};

/**
 * D3 "Bệnh án lâm sàng": the parts of the record for its type (CAP or MAN), each a card that opens in place with its own
 * form and its own save (D4 used to be a separate screen with the same cards). A closed record is read only.
 */
export function ClinicalTab({ record, onSaved }: ClinicalTabProps) {
  const [open, setOpen] = useState<RecordSectionKey>();
  const closed = isRecordClosed(record.status);

  return (
    <View style={styles.tab}>
      <ThemedText themeColor="inkSecondary" style={styles.note}>
        {closed ? 'Hồ sơ đã đóng: chỉ xem, không lưu được.' : 'Mỗi phần lưu riêng. Bấm vào một phần để nhập hoặc sửa.'}
      </ThemedText>
      <View style={styles.cards}>
        {recordSections(record.type).map((key) => {
          const data = record.sections[key];
          return (
            <AccordionCard
              key={key}
              title={RECORD_SECTION_LABEL[key]}
              meta={sectionHasData(data) ? 'Đã nhập' : 'Chưa nhập'}
              icon={SECTION_ICON[key]}
              tone={SECTION_TONE[key]}
              expanded={open === key}
              onToggle={() => setOpen((prev) => (prev === key ? undefined : key))}>
              <SectionForm
                groups={sectionGroups(key, record.type)}
                data={data}
                readOnly={closed}
                onSave={async (body) => {
                  const saved = await saveSection(record.id, key, record.type, body);
                  onSaved(key, saved);
                  return saved;
                }}
              />
            </AccordionCard>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tab: {
    gap: 8,
  },
  cards: {
    gap: 12,
  },
  note: {
    fontSize: 14,
    lineHeight: 22,
  },
});
