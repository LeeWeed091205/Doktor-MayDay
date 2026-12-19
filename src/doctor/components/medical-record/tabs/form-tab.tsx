import { isRecordClosed, type MedicalRecordDetail } from '@/doctor/api/medical-records';
import { RecordForm } from '@/doctor/components/medical-record/record-form';
import { TabEmpty } from '@/doctor/components/medical-record/tab-empty';

type FormTabProps = {
  record: MedicalRecordDetail;
};

/**
 * D3 "Biểu mẫu": the dynamic form the record follows (its template's sections and questions, filled and saved through
 * `/medical_records/{id}/answers`). A record made with `POST /patients/{id}/medical-records` follows no template.
 */
export function FormTab({ record }: FormTabProps) {
  if (!record.templateId) {
    return (
      <TabEmpty
        icon="FormOutlined"
        title="Hồ sơ chưa có biểu mẫu"
        text="Hồ sơ này không gắn mẫu biểu mẫu nào nên chưa có câu hỏi để điền."
      />
    );
  }
  return <RecordForm recordId={record.id} templateId={record.templateId} readOnly={isRecordClosed(record.status)} />;
}
