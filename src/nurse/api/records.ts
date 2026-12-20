import { apiRequest, isRealApiEnabled } from '@/shared/api/http';
import { ApiError, isApiError } from '@/shared/api/client';
import { getBranch, getEmployeeProfileRecord, getPersonProfile } from '@/shared/api/profile';
import { ResponseCode } from '@/shared/api/response-codes';

/**
 * Data of the nurse app, all from the backend (`/api/v1`, Swagger `/swagger-ui.html`). There is no mock: the backend is the
 * source of truth (CLAUDE.md), so without `EXPO_PUBLIC_API_TARGET` a screen shows the load error.
 * What the backend lets a nurse do is explicit only for the stimulation test (`DIEU_DUONG` in `StimulationTestController`);
 * the other endpoints below have no role rule beyond being signed in [Inference: not tried with a nurse account].
 */

function requireRealApi(): void {
  if (!isRealApiEnabled()) {
    throw new ApiError('Chưa cấu hình máy chủ: đặt EXPO_PUBLIC_API_TARGET (local hoặc vps) trong .env.');
  }
}

/** Spring page of the backend (`page` starts at 1 for the query, `number` of the answer is the page index). */
export type Page<T> = { content: T[]; number: number; size: number; totalElements: number; totalPages: number };

export type MedicalRecord = {
  record_id: number;
  patient_id: number;
  record_type: string;
  status: string;
  full_name: string | null;
  referral_diagnosis: string | null;
  initial_clinic_diagnosis: string | null;
  onset_duration_weeks: number | null;
  first_examination_at: string | null;
};

export type ExamSummary = {
  exam_id: number;
  record_id: number;
  visit_number: number | null;
  exam_date: string | null;
  exam_session_type: string | null;
  doctor: { doctor_id: number; doctor_name: string } | null;
  clinic: { clinic_id: number; clinic_name: string } | null;
  follow_up_date: string | null;
};

export type ExamDetail = ExamSummary & {
  record_type: string | null;
  serum_sample_collected: boolean | null;
  has_fever: boolean | null;
  fever_temperature_c: number | null;
  visit_summary: string | null;
  next_visit_plan: string | null;
  instructions: string | null;
};

export type VitalSigns = {
  vital_sign_id: number;
  exam_id: number;
  measured_at: string | null;
  consciousness_level: string | null;
  temperature: number | null;
  heart_rate: number | null;
  systolic_blood_pressure: number | null;
  diastolic_blood_pressure: number | null;
  respiratory_rate: number | null;
  oxygen_saturation: number | null;
};

export type StimulationResult = {
  stimulation_test_result_id: number;
  test_type_name: string | null;
  result: string | null;
  other_trigger_name: string | null;
  numeric_threshold: number | null;
  text_threshold: string | null;
  unit: string | null;
  itch_nrs_score: number | null;
  pain_nrs_score: number | null;
  burning_nrs_score: number | null;
};

export type StimulationSession = {
  stimulation_test_session_id: number;
  exam_id: number;
  antihistamine_discontinued: boolean | null;
  antihistamine_discontinuation_days: number | null;
  corticosteroid_discontinued: boolean | null;
  corticosteroid_discontinuation_days: number | null;
  results: StimulationResult[];
};

export type NurseProfile = { name: string; contact: string; branch: string };

export const PAGE_SIZE = 20;

/** `GET /medical-records`: page 1 is the first. */
export async function listRecords(page = 1): Promise<Page<MedicalRecord>> {
  requireRealApi();
  return apiRequest<Page<MedicalRecord>>(`/medical-records?page=${page}&size=${PAGE_SIZE}`);
}

export async function getRecord(recordId: string): Promise<MedicalRecord> {
  requireRealApi();
  return apiRequest<MedicalRecord>(`/medical-records/${encodeURIComponent(recordId)}`);
}

/** `GET /exams?record_id=`: the visits of one record. */
export async function listExams(recordId: string): Promise<ExamSummary[]> {
  requireRealApi();
  const page = await apiRequest<Page<ExamSummary> | ExamSummary[]>(`/exams?record_id=${encodeURIComponent(recordId)}&page=1&page_size=50`);
  return Array.isArray(page) ? page : (page?.content ?? []);
}

export async function getExam(examId: string): Promise<ExamDetail> {
  requireRealApi();
  return apiRequest<ExamDetail>(`/exams/${encodeURIComponent(examId)}`);
}

export async function listVitalSigns(examId: string): Promise<VitalSigns[]> {
  requireRealApi();
  const list = await apiRequest<VitalSigns[] | null>(`/vital-signs?exam_id=${encodeURIComponent(examId)}`);
  return list ?? [];
}

/** `GET /medical-records/{record_id}/exams/{exam_id}/stimulation-test-session` (explicitly open to the nurse role); null when the exam has none. */
export async function getStimulationSession(recordId: string, examId: string): Promise<StimulationSession | null> {
  requireRealApi();
  try {
    const session = await apiRequest<StimulationSession | null>(
      `/medical-records/${encodeURIComponent(recordId)}/exams/${encodeURIComponent(examId)}/stimulation-test-session`
    );
    return session ?? null;
  } catch (error) {
    if (isApiError(error, ResponseCode.RESOURCE_NOT_FOUND)) {
      return null;
    }
    throw error;
  }
}

/** Name and phone of the account, and the name of the branch when the account has an employee record. */
export async function getNurseProfile(): Promise<NurseProfile> {
  requireRealApi();
  const person = await getPersonProfile();
  let branch = '—';
  try {
    branch = (await getBranch((await getEmployeeProfileRecord()).branch_id)).branch_name;
  } catch {
    // No employee record or no branch: the branch line stays "—".
  }
  return { name: person.full_name, contact: person.phone_number ?? '—', branch };
}
