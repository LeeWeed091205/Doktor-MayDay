import { findingsGroups, saveFindings } from '@/doctor/api/exam-findings';
import { ExamPartFrame } from '@/doctor/components/medical-record/exam-part-frame';
import { PartCard, PartHint } from '@/doctor/components/medical-record/part-card';
import { SectionForm } from '@/doctor/components/medical-record/section-form';

/**
 * D6a "Khám lâm sàng" (task 3.6): the clinical findings of the exam, CAP (sẩn phù, triệu chứng) or MAN (sẩn phù, phù
 * mạch, vị trí phù, AAS7, chẩn đoán tái khám) by the record's type, saved with one upsert.
 */
export default function ExamClinicalScreen() {
  return (
    <ExamPartFrame title="Khám lâm sàng">
      {(exam, { examId }) => (
        <>
          <PartHint>Ô để trống thì giữ nguyên giá trị cũ: máy chủ chưa cho xoá một trường đã nhập.</PartHint>
          <PartCard title="Kết quả khám lâm sàng" icon="MedicineBoxOutlined" tone="primary">
            <SectionForm
              groups={findingsGroups(exam.recordType)}
              data={exam.clinicalFindings}
              readOnly={false}
              onSave={(body) => saveFindings(examId, exam.recordType, body)}
            />
          </PartCard>
        </>
      )}
    </ExamPartFrame>
  );
}
