import type { Uas7ScoreResponse } from '@/shared/api/generated/schema';
import * as uas7Service from '@/shared/api/services/uas7';

/** ISS and HSS are scored 0 to 3 a day; the backend refuses anything else. */
export const UAS_DAY_MAX = 3;

/** A saved daily score: its id and the two fields no screen asks for, which an update has to send back. */
export type StoredDailyScore = {
  id: string;
  /** null when the patient gave none. */
  medicationStatus: string | null;
  /** `HOP_LE` (the day counts) or `KHONG_HOP_LE`. */
  dayStatus: string;
};

export function toStoredDailyScore(dto: Uas7ScoreResponse): StoredDailyScore {
  return {
    id: String(dto.uas7_id ?? ''),
    medicationStatus: dto.medication_adherence_status ?? null,
    dayStatus: dto.daily_status ?? 'HOP_LE',
  };
}

/**
 * UAS7_SCORE_UPDATE_DAILY_SCORE · `PUT /uas7-scores/{id}`: corrects the itch (ISS) and the wheals (HSS) of a day, by the
 * patient or the doctor. The backend adds them up into the day's UAS. The design requires all four fields, so the medication
 * and day status go back as they are stored.
 */
export async function updateDailyScore(stored: StoredDailyScore, scores: { iss: number; hss: number }): Promise<void> {
  await uas7Service.updateDailyScore({
    params: { uas7_score_id: Number(stored.id) },
    body: {
      hss_score: scores.hss,
      iss_score: scores.iss,
      medication_adherence_status: stored.medicationStatus,
      daily_status: stored.dayStatus,
    },
  });
}
