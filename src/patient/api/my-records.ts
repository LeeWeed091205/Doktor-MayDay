import { getStopInstructions, listPrescriptions, type Prescription, type StopInstruction } from '@/doctor/api/exam-orders';
import {
  getMedicalRecord,
  RECORD_TYPE_LABEL,
  toRecordType,
  type MedicalRecordDetail,
  type RecordStatus,
  type RecordType,
} from '@/doctor/api/medical-records';
import { deleteRecordFile, listRecordFiles, uploadRecordFile, type PickedFile, type RecordFile } from '@/doctor/api/record-files';
import { ApiError } from '@/shared/api/client';
import type { ExamHistoryResponse } from '@/shared/api/generated/schema';
import * as catalogsService from '@/shared/api/services/catalogs';
import * as medicalRecordsService from '@/shared/api/services/medical-records';
import { getCurrentSession } from '@/shared/auth/session';

// "Hồ sơ của tôi" of the patient with the backend (tasks 6.6 to 6.8 of docs/tasks/6-dot-2-benh-nhan-admin.md): the list of
// records (P11), one record (P12), one exam (P13), the prescriptions (P14) and the files of a record. The maps are the
// doctor's (src/doctor/api/), which the patient may call for their own records. Backend only: without EXPO_PUBLIC_API_URL
// the Hồ sơ tab keeps the mock of src/patient/api/home.ts and these screens cannot be opened.

// ---- P11: the list --------------------------------------------------------------------------------------------------

export type MyRecordItem = {
  id: string;
  type: RecordType | null;
  /** null when the record could not be read or has a status the app does not know. */
  status: RecordStatus | null;
  /** The clinic's diagnosis, else the referral one, else the record type ("Mày đay mạn"). */
  title: string;
  examCount: number;
  /** 'YYYY-MM-DD' of the newest exam, or null. */
  latestExamDate: string | null;
  /** Doctor and clinic of the newest exam; '' when unknown. */
  doctorName: string;
  clinicName: string;
};

/** What `getMyRecords` (home.ts) answers with the backend; the screen tells it from the mock's `MyRecords` by `kind`. */
export type MyRecordList = { kind: 'backend'; items: MyRecordItem[] };

export function isMyRecordList(value: unknown): value is MyRecordList {
  return typeof value === 'object' && value !== null && (value as { kind?: unknown }).kind === 'backend';
}

function myPatientId(): string {
  const personId = getCurrentSession()?.personId;
  if (personId == null) {
    throw new ApiError('Phiên đăng nhập không có mã bệnh nhân. Hãy đăng nhập lại.');
  }
  return String(personId);
}

function recordTitle(detail: MedicalRecordDetail | null, type: RecordType | null): string {
  const diagnosis = detail?.initialClinicDiagnosis.trim() || detail?.referralDiagnosis.trim();
  if (diagnosis) return diagnosis;
  return type ? RECORD_TYPE_LABEL[type] : 'Hồ sơ bệnh án';
}

/**
 * The patient's records, newest exam first. The backend has no "my records" API yet (BE-4): MEDICAL_RECORDS_GET_PATIENT_RECORD_HISTORY
 * answers one row per exam, so the rows are grouped by `record_id`, and a record without any exam does not show. Each
 * record is then read (MEDICAL_RECORDS_GET_MEDICAL_RECORD) for its status and diagnosis; a record that fails to read
 * still shows, without them.
 */
export async function getMyRecordList(): Promise<MyRecordList> {
  const history = await medicalRecordsService.getPatientRecordHistory({ params: { patient_id: myPatientId() } });

  const byRecord = new Map<string, ExamHistoryResponse[]>();
  for (const row of history ?? []) {
    if (row.record_id == null) continue;
    const id = String(row.record_id);
    byRecord.set(id, [...(byRecord.get(id) ?? []), row]);
  }

  const items = await Promise.all(
    [...byRecord.entries()].map(async ([id, rows]): Promise<MyRecordItem> => {
      const latest = rows.reduce((newest, row) =>
        (row.exam_date ?? '') > (newest.exam_date ?? '') ||
        ((row.exam_date ?? '') === (newest.exam_date ?? '') && (row.visit_number ?? 0) > (newest.visit_number ?? 0))
          ? row
          : newest,
      );
      const detail = await getMedicalRecord(id).catch(() => null);
      const type = detail?.type ?? toRecordType(latest.record_type);
      return {
        id,
        type,
        status: detail?.status ?? null,
        title: recordTitle(detail, type),
        examCount: rows.length,
        latestExamDate: latest.exam_date ?? null,
        doctorName: latest.doctor?.doctor_name ?? '',
        clinicName: latest.clinic?.clinic_name ?? '',
      };
    }),
  );
  items.sort((a, b) => (b.latestExamDate ?? '').localeCompare(a.latestExamDate ?? '') || Number(b.id) - Number(a.id));
  return { kind: 'backend', items };
}

// P12 (one record and its exams) and P13 (one exam and its parts) read with the doctor's functions straight from
// src/doctor/api/: getMedicalRecord, listExams, getExam, listVitalSigns, listLesionDetails, getLabResults, getStimulation.

// ---- P14: prescriptions -----------------------------------------------------------------------------------------------

export type MyPrescription = Prescription & {
  /** "Ngừng thuốc trước lần khám sau", or [] when there is none or it could not be read. */
  stops: StopInstruction[];
};

/** Names already read from the catalogue, by `medicine_id`. */
const medicineNames = new Map<string, string>();

async function medicineName(id: string): Promise<string> {
  const known = medicineNames.get(id);
  if (known !== undefined) return known;
  const name = await catalogsService
    .getMedicine({ params: { medicine_id: id } })
    .then((dto) => dto.medicine_name ?? '')
    .catch(() => '');
  if (name) medicineNames.set(id, name);
  return name;
}

/**
 * PRESCRIPTIONS_GET_PRESCRIPTIONS of the record, newest first, with the stop instructions of each
 * (PRESCRIPTIONS_GET_STOP_MEDICATION). An item of the catalogue whose name the list left out is named from MEDICINE_GET.
 */
export async function listMyPrescriptions(recordId: string): Promise<MyPrescription[]> {
  const prescriptions = await listPrescriptions(recordId);
  return Promise.all(
    prescriptions.map(async (prescription) => {
      const [items, stops] = await Promise.all([
        Promise.all(
          prescription.items.map(async (item) =>
            item.medicineName || !item.medicineId ? item : { ...item, medicineName: await medicineName(item.medicineId) },
          ),
        ),
        getStopInstructions(prescription.id).catch(() => []),
      ]);
      return { ...prescription, items, stops };
    }),
  );
}

// ---- 6.8: files of a record -------------------------------------------------------------------------------------------

/**
 * The purpose a photo sent by the patient is saved with. The backend does not say who uploaded a file (BE-24), so this is
 * how the app knows which photos are the patient's own: only those can be deleted here. The doctor sees it as the purpose.
 */
export const PATIENT_PURPOSE = 'Ảnh bệnh nhân gửi';

export type MyRecordFile = RecordFile & { own: boolean };

/** MEDIA_GET_ATTACHMENTS. The links live about 15 minutes: read the list again whenever the screen opens. */
export async function listMyFiles(recordId: string): Promise<MyRecordFile[]> {
  const files = await listRecordFiles(recordId);
  return files.map((file) => ({ ...file, own: file.purpose === PATIENT_PURPOSE }));
}

/** MEDIA_CREATE_ATTACHMENT: one photo, at most 5 MB, with the patient's own note. */
export async function uploadMyFile(recordId: string, file: PickedFile, description: string): Promise<void> {
  await uploadRecordFile(recordId, file, PATIENT_PURPOSE, description);
}

/** Deletes one of the patient's own photos. */
export async function deleteMyFile(file: MyRecordFile): Promise<void> {
  if (!file.own) {
    throw new ApiError('Bạn chỉ xoá được ảnh do chính mình gửi.');
  }
  await deleteRecordFile(file.id);
}
