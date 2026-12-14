import { recordCode, type MedicalRecordDetail } from '@/doctor/api/medical-records';
import { TabEmpty } from '@/doctor/components/medical-record/tab-empty';

type FilesTabProps = {
  record: MedicalRecordDetail;
};

// TODO(3.9, làn K): tệp đính kèm của hồ sơ (D8). This file belongs to the exams lane: fill it in here, the D3 screen
// already shows it and passes the record.
export function FilesTab({ record }: FilesTabProps) {
  return (
    <TabEmpty
      icon="PictureOutlined"
      title="Tệp đính kèm"
      text={`Ảnh và tài liệu của hồ sơ ${recordCode(record.id)} sẽ hiện ở đây.`}
    />
  );
}
