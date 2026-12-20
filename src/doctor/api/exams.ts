import { toRecordType, type RecordType } from '@/doctor/api/medical-records';
import type { ExamDetailResponse, ExamResponse, UpdateExamRequest } from '@/shared/api/generated/schema';
import * as examsService from '@/shared/api/services/exams';

// Exam sessions of a medical record (MEDICAL_RECORDS_*_EXAM*), for the "Phiên khám" tab of D3 (D5) and the exam screen
// D6. Like medical-records.ts, these screens only open with EXPO_PUBLIC_API_URL, so this module has no mock: see
// docs/tasks/3-bac-si-ho-so.md, tasks 3.5 to 3.7.

/** `draft` while the doctor is still writing the exam, `completed` once it is finished. */
export type ExamStatus = 'draft' | 'completed';
export const EXAM_STATUS_LABEL: Record<ExamStatus, string> = { draft: 'Đang khám', completed: 'Đã hoàn tất' };

export type ExamSummary = {
  id: string;
  recordId: string;
  /** Type of the record the exam belongs to; decides the CAP or MAN forms of D6a. */
  recordType: RecordType | null;
  /** "Lần khám thứ", counted by the backend from 1. */
  visitNumber: number | null;
  /** Null when the backend sends none: it is in the API design, the backend may not have it yet. */
  status: ExamStatus | null;
  /** 'YYYY-MM-DD', or null. */
  date: string | null;
  /** Free text of the backend ("loai_phien_kham"), '' when not set. */
  sessionType: string;
  doctorName: string;
  /** '' when the exam has no clinic. */
  clinicId: string;
  clinicName: string;
};

export type ExamDetail = ExamSummary & {
  serumCollected: boolean | null;
  hasFever: boolean | null;
  /** °C, or null. */
  temperature: number | null;
  /** 'YYYY-MM-DD', or null. */
  followUpDate: string | null;
  summary: string;
  nextPlan: string;
  instructions: string;
  /** The CAP or MAN clinical findings of the exam as the backend returns them (D6a, task 3.6), or null. */
  clinicalFindings: Record<string, unknown> | null;
};

// The list of exams has no type in the OpenAPI document ("data: object"); these are the fields of the backend's
// ExamSummaryResponse that the list uses, the same names as in ExamResponse.
type ExamSummaryDto = Pick<
  ExamResponse,
  'exam_id' | 'record_id' | 'record_type' | 'status' | 'visit_number' | 'exam_date' | 'exam_session_type' | 'doctor' | 'clinic' | 'clinic_id'
>;

function toSummary(dto: ExamSummaryDto): ExamSummary {
  const clinicId = dto.clinic?.clinic_id ?? dto.clinic_id;
  return {
    id: String(dto.exam_id ?? ''),
    recordId: String(dto.record_id ?? ''),
    recordType: toRecordType(dto.record_type),
    visitNumber: dto.visit_number ?? null,
    status: dto.status === 'draft' || dto.status === 'completed' ? dto.status : null,
    date: dto.exam_date ?? null,
    sessionType: dto.exam_session_type ?? '',
    doctorName: dto.doctor?.doctor_name ?? '',
    clinicId: clinicId == null ? '' : String(clinicId),
    clinicName: dto.clinic?.clinic_name ?? '',
  };
}

function toDetail(dto: ExamDetailResponse): ExamDetail {
  return {
    ...toSummary(dto),
    serumCollected: dto.serum_sample_collected ?? null,
    hasFever: dto.has_fever ?? null,
    temperature: dto.fever_temperature_c ?? null,
    followUpDate: dto.follow_up_date ?? null,
    summary: dto.visit_summary ?? '',
    nextPlan: dto.next_visit_plan ?? '',
    instructions: dto.instructions ?? '',
    clinicalFindings: dto.clinical_findings ?? null,
  };
}

/** D5: every exam of the record, by visit number. Asked without a page, the backend returns them all as one list. */
export async function listExams(recordId: string): Promise<ExamSummary[]> {
  const data: unknown = await examsService.getListExams({ query: { record_id: Number(recordId) } });
  const list = Array.isArray(data) ? data : ((data as { items?: unknown[] } | null)?.items ?? []);
  return (list as ExamSummaryDto[]).map(toSummary);
}

export async function getExam(id: string): Promise<ExamDetail> {
  return toDetail(await examsService.getExamDetails({ params: { exam_id: Number(id) } }));
}

export type NewExamInput = {
  recordId: string;
  clinicId: string;
  /** 'YYYY-MM-DD'. */
  date: string;
  /** '' to leave it unset. */
  sessionType: string;
};

/** D5 "Tạo phiên khám". The backend numbers the visit itself. Returns the new exam's id. */
export async function createExam(input: NewExamInput): Promise<string> {
  const sessionType = input.sessionType.trim();
  const dto = await examsService.createExam({
    body: {
      record_id: Number(input.recordId),
      clinic_id: Number(input.clinicId),
      exam_date: input.date,
      ...(sessionType === '' ? {} : { exam_session_type: sessionType }),
    },
  });
  return String(dto.exam_id ?? '');
}

/**
 * D6: the fields of the exam the doctor changed. A field left out keeps its value: the backend's update ignores absent
 * fields, so a field cannot be emptied once set.
 */
export type ExamChange = {
  clinicId?: string;
  date?: string;
  sessionType?: string;
  serumCollected?: boolean;
  hasFever?: boolean;
  temperature?: number;
  followUpDate?: string;
  summary?: string;
  nextPlan?: string;
  instructions?: string;
  status?: ExamStatus;
};

export async function updateExam(id: string, change: ExamChange): Promise<ExamDetail> {
  const body: UpdateExamRequest = {
    clinic_id: change.clinicId === undefined ? undefined : Number(change.clinicId),
    exam_date: change.date,
    exam_session_type: change.sessionType,
    serum_sample_collected: change.serumCollected,
    has_fever: change.hasFever,
    fever_temperature_c: change.temperature,
    follow_up_date: change.followUpDate,
    visit_summary: change.summary,
    next_visit_plan: change.nextPlan,
    instructions: change.instructions,
    status: change.status,
  };
  await examsService.updateExam({ params: { exam_id: Number(id) }, body });
  // The update answers an ExamResponse without the clinical findings: read the whole exam again.
  return getExam(id);
}
