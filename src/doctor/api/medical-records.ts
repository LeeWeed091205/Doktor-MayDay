import { isApiError } from '@/shared/api/client';
import type { MedicalRecordResponse } from '@/shared/api/generated/schema';
import { ResponseCode } from '@/shared/api/response-codes';
import * as medicalRecordsService from '@/shared/api/services/medical-records';

// Medical records of the backend (MEDICAL_RECORDS_*), for the screens under src/doctor/pages/medical-record/ (D1–D4).
// Those screens only open when EXPO_PUBLIC_API_URL is set (without it the old worklist and record screens stay), so this
// module has no mock: see docs/tasks/3-bac-si-ho-so.md.

/** CAP: acute urticaria (mày đay cấp), MAN: chronic (mày đay mạn). */
export type RecordType = 'CAP' | 'MAN';
export type RecordStatus = 'draft' | 'pending' | 'in_progress' | 'completed' | 'cancelled';

export const RECORD_TYPES: readonly RecordType[] = ['CAP', 'MAN'];
export const RECORD_STATUSES: readonly RecordStatus[] = ['draft', 'pending', 'in_progress', 'completed', 'cancelled'];

export const RECORD_TYPE_LABEL: Record<RecordType, string> = {
  CAP: 'Mày đay cấp',
  MAN: 'Mày đay mạn',
};

// The labels of the statuses the old worklist also has ("Đang xử lý", "Hoàn tất") are kept as they are.
export const RECORD_STATUS_LABEL: Record<RecordStatus, string> = {
  draft: 'Nháp',
  pending: 'Chờ xử lý',
  in_progress: 'Đang xử lý',
  completed: 'Hoàn tất',
  cancelled: 'Đã huỷ',
};

/** A completed or cancelled record cannot change any more: the backend refuses any update. */
export function isRecordClosed(status: RecordStatus | null): boolean {
  return status === 'completed' || status === 'cancelled';
}

/** "HS-12": how the screens show a `record_id`. */
export function recordCode(id: string): string {
  return `HS-${id}`;
}

export function toRecordType(value: string | null | undefined): RecordType | null {
  return value === 'CAP' || value === 'MAN' ? value : null;
}

export function toRecordStatus(value: string | null | undefined): RecordStatus | null {
  return RECORD_STATUSES.find((status) => status === value) ?? null;
}

export type MedicalRecordSummary = {
  id: string;
  patientId: string;
  patientName: string;
  /** null when the backend sends a value the app does not know. */
  type: RecordType | null;
  /** null when the backend sends a value the app does not know. */
  status: RecordStatus | null;
};

export type MedicalRecordFilter = {
  type?: RecordType;
  status?: RecordStatus;
};

export type MedicalRecordPage = {
  items: MedicalRecordSummary[];
  /** The page that was asked for, counted from 1. */
  page: number;
  hasMore: boolean;
  /** Records matching the filter on every page; absent when the backend did not say. */
  total?: number;
};

export const RECORDS_PAGE_SIZE = 20;

function toSummary(dto: MedicalRecordResponse): MedicalRecordSummary {
  return {
    id: String(dto.record_id ?? ''),
    patientId: String(dto.patient_id ?? ''),
    patientName: dto.full_name ?? '',
    type: toRecordType(dto.record_type),
    status: toRecordStatus(dto.status),
  };
}

/**
 * MEDICAL_RECORDS_LIST_MEDICAL_RECORDS, one page. `page` counts from 1, as the backend takes it; its answer counts
 * `number` from 0 (page 1 answers `number: 0`), so the page is not read back from it.
 */
export async function listMedicalRecords(filter: MedicalRecordFilter, page: number): Promise<MedicalRecordPage> {
  try {
    const data = await medicalRecordsService.listMedicalRecords({
      query: { record_type: filter.type, status: filter.status, page, size: RECORDS_PAGE_SIZE },
    });
    const totalPages = data.totalPages ?? 0;
    return {
      items: (data.content ?? []).map(toSummary),
      page,
      hasMore: page < totalPages,
      total: data.totalElements ?? undefined,
    };
  } catch (error) {
    // A page past the last one may answer "not found", for example when records were deleted between two loads. An empty
    // first page answers an empty list, so "not found" on page 1 is a real error.
    if (page > 1 && isApiError(error, ResponseCode.RESOURCE_NOT_FOUND)) {
      return { items: [], page, hasMore: false };
    }
    throw error;
  }
}

// ---- D3: one record ------------------------------------------------------------------------------------------------

/** Family history ("Tiền sử gia đình"), as the backend stores it, without diacritics. */
export type FamilyHistory = 'Co' | 'Khong' | 'Khong ro';
export const FAMILY_HISTORIES: readonly FamilyHistory[] = ['Co', 'Khong', 'Khong ro'];
export const FAMILY_HISTORY_LABEL: Record<FamilyHistory, string> = { Co: 'Có', Khong: 'Không', 'Khong ro': 'Không rõ' };

/** Outcome of the treatment for the health insurance ("Kết quả điều trị"), as the backend stores it. */
export type TreatmentOutcome = 'Khoi benh' | 'Do' | 'Khong do' | 'Nang hon' | 'Chet' | 'Bien chung';
export const TREATMENT_OUTCOMES: readonly TreatmentOutcome[] = ['Khoi benh', 'Do', 'Khong do', 'Nang hon', 'Bien chung', 'Chet'];
export const TREATMENT_OUTCOME_LABEL: Record<TreatmentOutcome, string> = {
  'Khoi benh': 'Khỏi bệnh',
  Do: 'Đỡ',
  'Khong do': 'Không đỡ',
  'Nang hon': 'Nặng hơn',
  'Bien chung': 'Biến chứng',
  Chet: 'Tử vong',
};

/** The parts of a record that D4 (tasks 3.4b, 3.4c) saves one by one. Which of them a record has depends on its type. */
export type RecordSectionKey = 'diagnosis' | 'infectionStatus' | 'previousEpisodes' | 'selfHistory' | 'allergyContext';

export const RECORD_SECTION_LABEL: Record<RecordSectionKey, string> = {
  diagnosis: 'Chẩn đoán',
  infectionStatus: 'Tình trạng nhiễm trùng',
  previousEpisodes: 'Các đợt bệnh trước',
  selfHistory: 'Tiền sử bản thân',
  allergyContext: 'Bối cảnh dị ứng',
};

/** The parts of D4 for a record type, in the order of the form. */
export function recordSections(type: RecordType | null): RecordSectionKey[] {
  if (type === 'CAP') return ['diagnosis', 'infectionStatus', 'selfHistory', 'allergyContext'];
  if (type === 'MAN') return ['diagnosis', 'previousEpisodes', 'selfHistory', 'allergyContext'];
  return ['selfHistory', 'allergyContext'];
}

/** A part as the backend returns it inside the record; its fields are read by the D4 forms. */
export type RecordSection = Record<string, unknown>;

export type MedicalRecordDetail = MedicalRecordSummary & {
  referralDiagnosis: string;
  initialClinicDiagnosis: string;
  onsetWeeks: number | null;
  /** ISO time ("2026-12-01T02:00:00Z"), or null. */
  firstExaminationAt: string | null;
  /** 'YYYY-MM-DD', or null. */
  outpatientStart: string | null;
  /** 'YYYY-MM-DD', or null. */
  outpatientEnd: string | null;
  insuranceOutcome: TreatmentOutcome | null;
  familyHistory: FamilyHistory | null;
  familyHistoryDetails: string;
  treatedBeforeFirstVisit: boolean | null;
  /** Code of the form template the record follows (D3 "Biểu mẫu"), or '' when it follows none. */
  templateId: string;
  /** Each part as the backend returns it, or null when the record has none. */
  sections: Record<RecordSectionKey, RecordSection | null>;
};

// Keys every part carries whether or not the doctor filled it in.
const SECTION_META_KEYS = new Set(['record_type', 'created_at', 'updated_at']);

/** True when the doctor saved something in the part: a value other than its ids and timestamps. */
export function sectionHasData(section: RecordSection | null): boolean {
  if (!section) return false;
  return Object.entries(section).some(
    ([key, value]) =>
      !key.endsWith('_id') &&
      !SECTION_META_KEYS.has(key) &&
      value !== null &&
      value !== '' &&
      !(Array.isArray(value) && value.length === 0),
  );
}

function asSection(value: unknown): RecordSection | null {
  return value !== null && typeof value === 'object' ? (value as RecordSection) : null;
}

/** MEDICAL_RECORDS_GET_MEDICAL_RECORD. A record that does not exist throws an ApiError with code 1004. */
export async function getMedicalRecord(id: string): Promise<MedicalRecordDetail> {
  const dto = await medicalRecordsService.getMedicalRecord({ params: { id } });
  return {
    ...toSummary(dto),
    referralDiagnosis: dto.referral_diagnosis ?? '',
    initialClinicDiagnosis: dto.initial_clinic_diagnosis ?? '',
    onsetWeeks: dto.onset_duration_weeks ?? null,
    firstExaminationAt: dto.first_examination_at ?? null,
    outpatientStart: dto.outpatient_treatment_start_date ?? null,
    outpatientEnd: dto.outpatient_treatment_end_date ?? null,
    insuranceOutcome: TREATMENT_OUTCOMES.find((outcome) => outcome === dto.insurance_treatment_outcome) ?? null,
    familyHistory: FAMILY_HISTORIES.find((value) => value === dto.family_history) ?? null,
    familyHistoryDetails: dto.family_history_details ?? '',
    treatedBeforeFirstVisit: dto.treated_before_first_visit ?? null,
    templateId: dto.template_id ?? '',
    sections: {
      diagnosis: asSection(dto.diagnosis),
      infectionStatus: asSection(dto.infection_status),
      previousEpisodes: asSection(dto.previous_episodes),
      selfHistory: asSection(dto.self_history),
      allergyContext: asSection(dto.allergy_context),
    },
  };
}

/**
 * The general fields of D3 the doctor can change. A field left out is not sent, and the backend keeps its value: it has
 * no way to clear a field once set.
 */
export type GeneralInfoChange = {
  referralDiagnosis?: string;
  initialClinicDiagnosis?: string;
  onsetWeeks?: number;
  /** ISO time. */
  firstExaminationAt?: string;
  /** 'YYYY-MM-DD'. */
  outpatientStart?: string;
  /** 'YYYY-MM-DD'. */
  outpatientEnd?: string;
  insuranceOutcome?: TreatmentOutcome;
  familyHistory?: FamilyHistory;
  /** Required by the backend when `familyHistory` is 'Co', refused otherwise. */
  familyHistoryDetails?: string;
  treatedBeforeFirstVisit?: boolean;
};

/**
 * MEDICAL_RECORDS_UPDATE_MEDICAL_RECORD with the general fields. A wrong value throws an ApiError with code 1001 and
 * the backend's Vietnamese reason.
 */
export async function updateGeneralInfo(id: string, change: GeneralInfoChange): Promise<void> {
  await medicalRecordsService.updateMedicalRecord({
    params: { id },
    body: {
      chan_doan_tuyen_truoc: change.referralDiagnosis,
      chan_doan_ban_dau_phong_kham: change.initialClinicDiagnosis,
      thoi_gian_khoi_phat_tuan: change.onsetWeeks,
      thoi_diem_kham_lan_dau: change.firstExaminationAt,
      ngay_bat_dau_dieu_tri_ngoai_tru: change.outpatientStart,
      ngay_ket_thuc_dieu_tri_ngoai_tru: change.outpatientEnd,
      ket_qua_dieu_tri_bao_hiem: change.insuranceOutcome,
      tien_su_gia_dinh: change.familyHistory,
      tien_su_gia_dinh_ghi_ro: change.familyHistory === 'Co' ? change.familyHistoryDetails : undefined,
      da_dieu_tri_truoc_kham: change.treatedBeforeFirstVisit,
    },
  });
}

/**
 * Where a doctor may take a record from `from` (the status flow of the backend, 2026-12-22). Never `pending`: a doctor who
 * writes a record is in charge of it, and a record with a doctor in charge cannot go back to pending. A closed record
 * stays closed: only an admin reopens it.
 */
const NEXT_STATUSES: Record<RecordStatus, readonly RecordStatus[]> = {
  draft: ['in_progress', 'cancelled'],
  pending: ['in_progress', 'cancelled'],
  in_progress: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
};

/** The statuses the doctor can pick for a record: its own status, then the moves the flow allows. */
export function statusChoices(current: RecordStatus | null): RecordStatus[] {
  return current === null ? [] : [current, ...NEXT_STATUSES[current]];
}

/**
 * A record waiting for a doctor: the backend makes a record a patient or an admin creates `pending`, and moves it out of
 * `pending` once a doctor is in charge. A `draft` may already have one (the doctor who created it), so it is not offered.
 */
export function canClaimRecord(status: RecordStatus | null): boolean {
  return status === 'pending';
}

/** MEDICAL_RECORDS_UPDATE_MEDICAL_RECORD with the status only. The screens never move a closed record. */
export async function setRecordStatus(id: string, status: RecordStatus): Promise<void> {
  await medicalRecordsService.updateMedicalRecord({ params: { id }, body: { trang_thai: status } });
}

/**
 * The doctor takes charge of a record: MEDICAL_RECORDS_UPDATE_MEDICAL_RECORD with `in_progress`. The backend makes the first
 * doctor who writes an unassigned record its doctor in charge. A doctor who comes second gets 403 (code 1003), which
 * `isTakenByOtherDoctor` recognises.
 */
export async function claimMedicalRecord(id: string): Promise<void> {
  await setRecordStatus(id, 'in_progress');
}

/** Another doctor is in charge of the record: the backend answers a write with 403 (code 1003). */
export function isTakenByOtherDoctor(error: unknown): boolean {
  return isApiError(error, ResponseCode.ACCESS_DENIED);
}

// ---- D2: a new record -----------------------------------------------------------------------------------------------

/** The design classifies a record by how long the illness has lasted: under 6 weeks is acute (CAP), 6 weeks or more chronic (MAN). */
export const ACUTE_ONSET_LIMIT_WEEKS = 6;

/** The type D2 proposes for an onset of `weeks`; the doctor confirms or changes it. */
export function suggestRecordType(weeks: number): RecordType {
  return weeks < ACUTE_ONSET_LIMIT_WEEKS ? 'CAP' : 'MAN';
}

/** The patient already has an open record: the backend refuses a second one (409, code 1005). */
export const PATIENT_HAS_ACTIVE_RECORD = 'PATIENT_ALREADY_HAS_ACTIVE_RECORD';

export type NewMedicalRecord = {
  patientId: string;
  type: RecordType;
  onsetWeeks?: number;
  referralDiagnosis?: string;
  initialClinicDiagnosis?: string;
};

/**
 * MEDICAL_RECORDS_CREATE_MEDICAL_RECORD. Returns the id of the new record. A patient with an open record throws an ApiError
 * whose `errorKey` is `PATIENT_HAS_ACTIVE_RECORD`; a wrong value throws code 1001 with the backend's Vietnamese reason.
 */
export async function createMedicalRecord(input: NewMedicalRecord): Promise<string> {
  const dto = await medicalRecordsService.createMedicalRecord({
    params: { patient_id: Number(input.patientId) },
    body: {
      patient_id: Number(input.patientId),
      loai_benh_an: input.type,
      // The doctor who creates a record is in charge of it; without a status the backend would keep it a draft.
      trang_thai: 'in_progress',
      thoi_gian_khoi_phat_tuan: input.onsetWeeks,
      chan_doan_tuyen_truoc: input.referralDiagnosis,
      chan_doan_ban_dau_phong_kham: input.initialClinicDiagnosis,
    },
  });
  return String(dto.record_id);
}

/** "The record still has data under it" (exams, prescriptions, files): it cannot be deleted. */
export const RECORD_HAS_CHILD_DATA = 'MEDICAL_RECORD_HAS_CHILD_DATA';

/** MEDICAL_RECORDS_DELETE_MEDICAL_RECORD. A record with exams throws an ApiError whose `errorKey` is `RECORD_HAS_CHILD_DATA`. */
export async function deleteMedicalRecord(id: string): Promise<void> {
  await medicalRecordsService.deleteMedicalRecord({ params: { id } });
}

/**
 * The patient's name for the card on D3. The backend's record detail carries no name (BE-10), but the record list does,
 * so it is read from the patient's first record. Returns '' when none is found.
 */
export async function getPatientName(patientId: string): Promise<string> {
  const page = await medicalRecordsService.listMedicalRecords({ query: { patient_id: patientId, page: 1, size: 1 } });
  return page.content?.[0]?.full_name ?? '';
}
