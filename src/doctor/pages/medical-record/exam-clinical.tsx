import { StyleSheet } from 'react-native';

import { findingsGroups, saveFindings } from '@/doctor/api/exam-findings';
import { ExamPartFrame } from '@/doctor/components/medical-record/exam-part-frame';
import { SectionForm } from '@/doctor/components/medical-record/section-form';
import { ThemedText } from '@/shared/components/themed-text';

/**
 * D6a "Khám lâm sàng" (task 3.6): the clinical findings of the exam, CAP (sẩn phù, triệu chứng) or MAN (sẩn phù, phù
 * mạch, vị trí phù, AAS7, chẩn đoán tái khám) by the record's type, saved with one upsert.
 */
export default function ExamClinicalScreen() {
  return (
    <ExamPartFrame title="Khám lâm sàng">
      {(exam, { examId }) => (
        <>
          <ThemedText themeColor="inkTertiary" style={styles.note}>
            Ô để trống thì giữ nguyên giá trị cũ: máy chủ chưa cho xoá một trường đã nhập.
          </ThemedText>
          <SectionForm
            groups={findingsGroups(exam.recordType)}
            data={exam.clinicalFindings}
            readOnly={false}
            onSave={(body) => saveFindings(examId, exam.recordType, body)}
          />
        </>
      )}
    </ExamPartFrame>
  );
}

const styles = StyleSheet.create({
  note: {
    fontSize: 14,
    lineHeight: 22,
  },
});
