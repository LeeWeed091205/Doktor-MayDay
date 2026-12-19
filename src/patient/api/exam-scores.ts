import type { RecordSection, RecordType } from '@/doctor/api/medical-records';
import { getActivity, getProms } from '@/doctor/api/exam-orders';
import { getApiBaseUrl } from '@/shared/api/client';

// 6.15: the activity scores (UAS7, HSS7, ISS7) and the PROMs of one exam, read only. The patient can read only the exams of
// their own records; both calls exist only for an exam of a chronic (MAN) record. The doctor's functions already turn the
// backend's 404 ("the doctor has not entered the scores yet") into null, so they are used as they are.

export type ExamScores = {
  /** The activity assessment, null while the doctor has not entered one. */
  activity: RecordSection | null;
  /** The PROMs, null while the doctor has not entered them. */
  proms: RecordSection | null;
};

/** Fictional scores for the mock: no URL means no backend to ask. */
const MOCK_SCORES: ExamScores = {
  activity: {
    assessor_name: 'Trần Minh Anh',
    assessed_at: '2026-11-20T09:30:00+07:00',
    has_seven_days_data: true,
    hss7_wheal_without_medication: 12,
    iss7_itch_without_medication: 10,
    uas7_total_without_medication: 22,
    hss7_wheal_with_regular_medication: 6,
    iss7_itch_with_regular_medication: 5,
    uas7_total_with_regular_medication: 11,
  },
  proms: { updated_at: '2026-11-20T09:30:00+07:00', uct_score: 9, aect_score: 11, dlqi_score: 6, cu_q2ol_score: 38.5 },
};

/** The scores of the exam; both are null when the doctor has entered none. Only a MAN exam has any. */
export async function getExamScores(examId: string, recordType: RecordType | null | undefined): Promise<ExamScores> {
  if (recordType !== 'MAN') {
    return { activity: null, proms: null };
  }
  if (!getApiBaseUrl()) {
    return MOCK_SCORES;
  }
  const [activity, proms] = await Promise.all([getActivity(examId), getProms(examId)]);
  return { activity, proms };
}
