import { listExams, type ExamSummary } from '@/doctor/api/exams';
import { isApiError } from '@/shared/api/client';
import type { PreVisitReportResponse } from '@/shared/api/generated/schema';
import { ResponseCode } from '@/shared/api/response-codes';
import * as preVisitReportService from '@/shared/api/services/pre-visit-report';
import {
  MEDICATION_ADHERENCE_LABEL,
  NON_ADHERENCE_REASON_LABEL,
  TREATMENT_RESPONSE_LABEL,
  labelOf,
} from '@/shared/constants/pre-visit-report';

export type PreVisitReport = {
  /** The exam the patient wrote it for: the one before the exam the doctor has open. */
  examId: string;
  adherence: string;
  /** Why the patient did not take the medicine as told; empty when they did. */
  reasons: string[];
  otherReason: string;
  hasSideEffects: boolean | null;
  sideEffects: string;
  response: string;
  /** What the patient wants to ask; the card highlights it. */
  question: string;
  /** ISO date-time the patient sent it, or ''. */
  sentAt: string;
};

/** `{ kind: 'none' }`: the patient has not sent one for the previous exam (the backend answers 404). */
export type PreviousReport = { kind: 'report'; report: PreVisitReport } | { kind: 'none' };

function toReport(examId: string, dto: PreVisitReportResponse): PreVisitReport {
  return {
    examId,
    adherence: labelOf(MEDICATION_ADHERENCE_LABEL, dto.medication_adherence),
    reasons: (dto.non_adherence_reasons ?? []).map((reason) => labelOf(NON_ADHERENCE_REASON_LABEL, reason)),
    otherReason: dto.non_adherence_other_reason ?? '',
    hasSideEffects: dto.has_side_effects ?? null,
    sideEffects: dto.side_effects_description ?? '',
    response: labelOf(TREATMENT_RESPONSE_LABEL, dto.treatment_response),
    question: dto.question_for_doctor ?? '',
    sentAt: dto.updated_at ?? dto.created_at ?? '',
  };
}

/** The exam just before `exam` in the same record, by visit number; undefined for the first exam. */
export function previousExam(exams: ExamSummary[], visitNumber: number | null): ExamSummary | undefined {
  if (visitNumber == null) {
    return undefined;
  }
  const visit = visitNumber;
  return exams
    .filter((candidate) => candidate.visitNumber != null && candidate.visitNumber < visit)
    .sort((a, b) => (b.visitNumber as number) - (a.visitNumber as number))[0];
}

/**
 * MEDICAL_RECORDS_GET_PRE_VISIT_REPORT · `GET /exams/{exam_id}/pre-visit-report` of the exam before the open one (D6).
 * Resolves to `undefined` when there is nothing to show a card for: the first exam of a record has no exam before it.
 */
export async function getPreviousVisitReport(recordId: string, visitNumber: number | null): Promise<PreviousReport | undefined> {
  const previous = previousExam(await listExams(recordId), visitNumber);
  if (!previous) {
    return undefined;
  }
  try {
    const dto = await preVisitReportService.getPreVisitReport({ params: { exam_id: Number(previous.id) } });
    return { kind: 'report', report: toReport(previous.id, dto) };
  } catch (error) {
    if (isApiError(error, ResponseCode.RESOURCE_NOT_FOUND)) {
      return { kind: 'none' };
    }
    throw error;
  }
}
