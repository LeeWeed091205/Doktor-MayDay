import { recordCode, type MedicalRecordDetail } from '@/doctor/api/medical-records';
import { TabEmpty } from '@/doctor/components/medical-record/tab-empty';

type ExamsTabProps = {
  record: MedicalRecordDetail;
};

// TODO(3.5, làn K): danh sách phiên khám (D5) của hồ sơ, tạo phiên và mở tổng quan phiên (D6). This file belongs to the
// exams lane: fill it in here, the D3 screen already shows it and passes the record.
export function ExamsTab({ record }: ExamsTabProps) {
  return (
    <TabEmpty
      icon="CalendarOutlined"
      title="Phiên khám"
      text={`Các lần khám của hồ sơ ${recordCode(record.id)} sẽ hiện ở đây.`}
    />
  );
}
