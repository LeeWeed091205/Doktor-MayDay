import type { RedAlertScreeningResponse } from '@/shared/api/generated/schema';
import * as triageService from '@/shared/api/services/triage';

// D7 "Diễn biến tại nhà" (task 3.8): the anaphylaxis screenings (red alert) a patient answered at home, read by the doctor
// from the backend. UAS7 and lesions are read by the patient profile screens (BS-24, BS-25, in patients.ts). AAS7 waits
// for BE-5.

// --- Red alert screening --------------------------------------------------------------------------------------------------

export type RedAlertScreening = {
  id: string;
  /** ISO time the patient finished (or started) the screening. */
  at: string;
  anaphylaxisRisk: boolean;
  /** The warning signs the patient answered "yes" to, in Vietnamese. */
  signs: string[];
  calledEmergency: boolean;
};

const SIGN_LABELS: [keyof RedAlertScreeningResponse, string][] = [
  ['has_breathing_difficulty', 'Khó thở'],
  ['has_dizziness_or_chest_tightness', 'Chóng mặt, tức ngực'],
  ['has_lip_tongue_or_throat_swelling', 'Sưng môi, lưỡi hoặc họng'],
  ['has_abdominal_pain_or_persistent_vomiting', 'Đau bụng, nôn kéo dài'],
];

function toScreening(dto: RedAlertScreeningResponse): RedAlertScreening {
  return {
    id: String(dto.screening_id ?? ''),
    at: dto.completed_at ?? dto.started_at ?? '',
    anaphylaxisRisk: dto.has_anaphylaxis_risk === true,
    signs: SIGN_LABELS.filter(([key]) => dto[key] === true).map(([, label]) => label),
    calledEmergency: dto.emergency_call_button_pressed === true || dto.confirmed_emergency_call === true,
  };
}

/** The anaphylaxis screenings (red alert) the patient answered on the app, newest first. */
export async function getRedAlertScreenings(patientId: string): Promise<RedAlertScreening[]> {
  const list = await triageService.listRedAlerts({ query: { patient_id: patientId } });
  return (list ?? []).map(toScreening).sort((a, b) => b.at.localeCompare(a.at));
}
