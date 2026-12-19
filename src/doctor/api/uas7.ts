import * as uas7Service from '@/shared/api/services/uas7';

/** ISS and HSS are scored 0 to 3 a day; the backend refuses anything else. */
export const UAS_DAY_MAX = 3;

/**
 * UAS7_UPDATE_DAILY_SCORE · `PUT /uas7-scores/{id}`: the doctor corrects the itch (ISS) and the wheals (HSS) the patient
 * noted for a day. The backend adds them up into the day's UAS.
 */
export async function updateDailyScore(id: string, scores: { iss: number; hss: number }): Promise<void> {
  await uas7Service.updateDailyScore({
    params: { uas7_score_id: Number(id) },
    body: { iss_score: scores.iss, hss_score: scores.hss },
  });
}
