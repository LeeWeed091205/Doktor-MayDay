import { MedicalRecordListScreen } from '@/doctor/pages/medical-record/list';

/**
 * Home tab "Hồ sơ" of the doctor app: the list of medical records (D1, GET /medical-records). The mock worklist (BS-10) was
 * removed because the backend has no worklist API; the list of records is what the backend offers in its place.
 */
export default function HomeTab() {
  return <MedicalRecordListScreen />;
}
