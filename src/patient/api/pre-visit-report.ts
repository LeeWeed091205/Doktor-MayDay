import { ApiError, getApiBaseUrl, isApiError } from '@/shared/api/client';
import type { PreVisitReportResponse, UpsertPreVisitReportRequest } from '@/shared/api/generated/schema';
import { ResponseCode } from '@/shared/api/response-codes';
import * as preVisitReportService from '@/shared/api/services/pre-visit-report';
import type { MedicationAdherence, NonAdherenceReason, TreatmentResponse } from '@/shared/constants/pre-visit-report';

// The patient's pre-visit report (B.9, task 7.4 of docs/tasks/7-dot-3-theo-api-design.md): before a chronic (MAN) follow-up,
// the patient tells the doctor how the treatment of the exam before went. `exam_id` is that previous exam: completed, with a
// follow-up date. MEDICAL_RECORDS_GET_PRE_VISIT_REPORT and MEDICAL_RECORDS_UPSERT_PRE_VISIT_REPORT. Without a URL it runs on
// a store in memory with three sample exams (MOCK_PRE_VISIT_EXAMS), which /dev/patient opens.

export const SIDE_EFFECTS_MAX = 1000;
export const QUESTION_MAX = 2000;

/** The form, holding the backend's slugs so a report read back selects the same answers. */
export type PreVisitAnswers = {
  adherence: MedicationAdherence | null;
  reasons: NonAdherenceReason[];
  otherReason: string;
  hasSideEffects: boolean | null;
  sideEffects: string;
  response: TreatmentResponse | null;
  question: string;
};

export const EMPTY_ANSWERS: PreVisitAnswers = {
  adherence: null,
  reasons: [],
  otherReason: '',
  hasSideEffects: null,
  sideEffects: '',
  response: null,
  question: '',
};

/** `none`: not sent yet (the backend answers 404), the form opens empty. */
export type MyPreVisitReport =
  | { kind: 'none' }
  | {
      kind: 'sent';
      answers: PreVisitAnswers;
      /** The doctor has opened the next exam: the report can only be read. */
      locked: boolean;
      /** ISO date-time of the last send, or ''. */
      sentAt: string;
      /** 'YYYY-MM-DD' of the follow-up the report is for, or null. */
      followUpDate: string | null;
    };

export type SaveOutcome =
  | { outcome: 'saved'; report: MyPreVisitReport }
  /** The doctor locked it meanwhile; `report` is what the backend keeps. */
  | { outcome: 'locked'; report: MyPreVisitReport }
  /** 1005 for the other reasons: the exam has no follow-up, or the record is closed. */
  | { outcome: 'not-allowed' };

/** Only these answers ask why. */
export function asksReasons(adherence: MedicationAdherence | null): boolean {
  return adherence === 'dung_khong_deu' || adherence === 'tu_dung_thuoc';
}

export type AnswerErrors = Partial<Record<'adherence' | 'reasons' | 'otherReason' | 'hasSideEffects' | 'sideEffects' | 'response' | 'question', string>>;

/** The Vietnamese error of each question that is not answered right; empty when the form can be sent. */
export function validateAnswers(answers: PreVisitAnswers): AnswerErrors {
  const errors: AnswerErrors = {};
  if (answers.adherence == null) {
    errors.adherence = 'Chọn cách bạn đã dùng thuốc.';
  }
  if (asksReasons(answers.adherence)) {
    if (answers.reasons.length === 0) {
      errors.reasons = 'Chọn ít nhất một lý do.';
    } else if (answers.reasons.includes('khac') && answers.otherReason.trim() === '') {
      errors.otherReason = 'Ghi lý do khác.';
    }
  }
  if (answers.hasSideEffects == null) {
    errors.hasSideEffects = 'Cho bác sĩ biết bạn có gặp tác dụng phụ không.';
  } else if (answers.hasSideEffects) {
    const text = answers.sideEffects.trim();
    if (text === '') {
      errors.sideEffects = 'Mô tả tác dụng phụ bạn gặp.';
    } else if (text.length > SIDE_EFFECTS_MAX) {
      errors.sideEffects = `Mô tả tối đa ${SIDE_EFFECTS_MAX} ký tự.`;
    }
  }
  if (answers.response == null) {
    errors.response = 'Chọn mức đáp ứng với điều trị.';
  }
  if (answers.question.trim().length > QUESTION_MAX) {
    errors.question = `Câu hỏi tối đa ${QUESTION_MAX} ký tự.`;
  }
  return errors;
}

/**
 * The PUT body. The PUT replaces the whole report, so every field of the form is sent; the reasons, the other reason and the
 * side-effect description only when their question applies. Call after `validateAnswers` found nothing.
 */
export function toRequest(answers: PreVisitAnswers): UpsertPreVisitReportRequest {
  if (answers.adherence == null || answers.hasSideEffects == null || answers.response == null) {
    throw new ApiError('Hãy trả lời đủ các câu bắt buộc.');
  }
  const withReasons = asksReasons(answers.adherence);
  const question = answers.question.trim();
  return {
    medication_adherence: answers.adherence,
    ...(withReasons ? { non_adherence_reasons: answers.reasons } : {}),
    ...(withReasons && answers.reasons.includes('khac') ? { non_adherence_other_reason: answers.otherReason.trim() } : {}),
    has_side_effects: answers.hasSideEffects,
    ...(answers.hasSideEffects ? { side_effects_description: answers.sideEffects.trim() } : {}),
    treatment_response: answers.response,
    ...(question === '' ? {} : { question_for_doctor: question }),
  };
}

function toReport(dto: PreVisitReportResponse): MyPreVisitReport {
  return {
    kind: 'sent',
    answers: {
      adherence: dto.medication_adherence ?? null,
      reasons: dto.non_adherence_reasons ?? [],
      otherReason: dto.non_adherence_other_reason ?? '',
      hasSideEffects: dto.has_side_effects ?? null,
      sideEffects: dto.side_effects_description ?? '',
      response: dto.treatment_response ?? null,
      question: dto.question_for_doctor ?? '',
    },
    locked: dto.locked === true,
    sentAt: dto.updated_at ?? dto.created_at ?? '',
    followUpDate: dto.follow_up_date ?? null,
  };
}

// ---- Mock -----------------------------------------------------------------------------------------------------------

const MOCK_LATENCY_MS = 300;

/** The sample exams of the mock, for the buttons of /dev/patient. */
export const MOCK_PRE_VISIT_EXAMS = { notSent: '9001', sent: '9002', locked: '9003' } as const;

const MOCK_FOLLOW_UP = '2027-01-05';

function mockReport(answers: PreVisitAnswers, locked: boolean): MyPreVisitReport {
  return { kind: 'sent', answers, locked, sentAt: new Date().toISOString(), followUpDate: MOCK_FOLLOW_UP };
}

const mockStore = new Map<string, MyPreVisitReport>([
  [
    MOCK_PRE_VISIT_EXAMS.sent,
    mockReport(
      {
        adherence: 'dung_khong_deu',
        reasons: ['quen_uong', 'khac'],
        otherReason: 'Đi công tác mấy ngày',
        hasSideEffects: true,
        sideEffects: 'Hơi buồn ngủ buổi sáng.',
        response: 'do_mot_phan',
        question: 'Tôi có thể uống thuốc buổi tối thay vì buổi sáng không?',
      },
      false,
    ),
  ],
  [
    MOCK_PRE_VISIT_EXAMS.locked,
    mockReport(
      { adherence: 'dung_deu', reasons: [], otherReason: '', hasSideEffects: false, sideEffects: '', response: 'do_nhieu', question: '' },
      true,
    ),
  ],
]);

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ---- API ------------------------------------------------------------------------------------------------------------

/** The report the patient sent for `examId`, or `{ kind: 'none' }` when there is none yet. */
export async function getMyPreVisitReport(examId: string): Promise<MyPreVisitReport> {
  if (!getApiBaseUrl()) {
    await wait(MOCK_LATENCY_MS);
    return mockStore.get(examId) ?? { kind: 'none' };
  }
  try {
    return toReport(await preVisitReportService.getPreVisitReport({ params: { exam_id: Number(examId) } }));
  } catch (error) {
    if (isApiError(error, ResponseCode.RESOURCE_NOT_FOUND)) {
      return { kind: 'none' };
    }
    throw error;
  }
}

/**
 * Sends the form. The backend answers 1005 for three reasons it does not tell apart (locked, no follow-up, record closed),
 * so the report is read again: locked means the doctor opened the next exam, anything else is "not allowed".
 */
export async function saveMyPreVisitReport(examId: string, answers: PreVisitAnswers): Promise<SaveOutcome> {
  const body = toRequest(answers);
  if (!getApiBaseUrl()) {
    await wait(MOCK_LATENCY_MS);
    const current = mockStore.get(examId);
    if (current?.kind === 'sent' && current.locked) {
      return { outcome: 'locked', report: current };
    }
    const report = mockReport(answers, false);
    mockStore.set(examId, report);
    return { outcome: 'saved', report };
  }
  try {
    const dto = await preVisitReportService.upsertPreVisitReport({ params: { exam_id: Number(examId) }, body });
    return { outcome: 'saved', report: toReport(dto) };
  } catch (error) {
    if (!isApiError(error, ResponseCode.CONFLICT)) {
      throw error;
    }
    const report = await getMyPreVisitReport(examId);
    return report.kind === 'sent' && report.locked ? { outcome: 'locked', report } : { outcome: 'not-allowed' };
  }
}
