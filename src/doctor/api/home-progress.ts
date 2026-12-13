import type { LesionMilestone, LesionSite, UasRow, UasWeek } from '@/doctor/api/patients';
import type {
  LesionEpisodeResponse,
  LesionLocationResponse,
  LesionPhotoResponse,
  RedAlertScreeningResponse,
  Uas7ScoreResponse,
} from '@/shared/api/generated/schema';
import * as lesionsService from '@/shared/api/services/lesions';
import * as triageService from '@/shared/api/services/triage';
import * as uas7Service from '@/shared/api/services/uas7';

// D7 "Diễn biến tại nhà" (task 3.8): what a patient records at home, read by the doctor from the backend. The screens of
// the patient profile (BS-24 UAS7, BS-25 lesions) keep their look; without EXPO_PUBLIC_API_URL they still read the mock of
// patients.ts, so this module has no mock. AAS7 waits for BE-5.

// --- UAS7 ----------------------------------------------------------------------------------------------------------------

/** Weeks the chart shows, as many as the mock draws. */
const CHART_WEEKS = 8;

export type HomeUas7 = {
  /** Oldest first, the last `CHART_WEEKS` weeks that have at least one score. */
  weeks: UasWeek[];
  /** Newest first, every week that has a score. */
  rows: UasRow[];
};

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

/** 'YYYY-MM-DD' of a local date. */
function isoDay(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** A 'YYYY-MM-DD' read as a local date, or null. */
function parseDay(value: string | null | undefined): Date | null {
  const match = value ? /^(\d{4})-(\d{2})-(\d{2})/.exec(value) : null;
  return match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : null;
}

/** Sunday that ends the calendar week (Monday to Sunday, as task 1.5 counts weeks) of `date`. */
function weekEnd(date: Date): Date {
  const daysToSunday = (7 - date.getDay()) % 7;
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + daysToSunday);
}

type WeekTotal = { end: string; iss: number; hss: number; uas: number; days: number };

/** Sums the daily scores of each calendar week. A day scored twice counts once, with its latest score. */
function weekTotals(scores: Uas7ScoreResponse[]): WeekTotal[] {
  const byDay = new Map<string, Uas7ScoreResponse>();
  for (const score of scores) {
    const day = parseDay(score.score_date);
    if (!day) continue;
    const key = isoDay(day);
    const kept = byDay.get(key);
    if (!kept || (score.created_at ?? '') > (kept.created_at ?? '')) {
      byDay.set(key, score);
    }
  }

  const weeks = new Map<string, WeekTotal>();
  for (const [day, score] of byDay) {
    const end = isoDay(weekEnd(parseDay(day) as Date));
    const week = weeks.get(end) ?? { end, iss: 0, hss: 0, uas: 0, days: 0 };
    week.iss += score.iss_score ?? 0;
    week.hss += score.hss_score ?? 0;
    week.uas += score.total_score ?? (score.iss_score ?? 0) + (score.hss_score ?? 0);
    week.days += 1;
    weeks.set(end, week);
  }
  return [...weeks.values()].sort((a, b) => b.end.localeCompare(a.end));
}

/** "dd/MM", the chart label of a week, by its Sunday. */
function shortDay(iso: string): string {
  const date = parseDay(iso) as Date;
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}`;
}

/** BS-24 with the backend: every UAS7 score of the patient, summed by calendar week. */
export async function getHomeUas7(patientId: string): Promise<HomeUas7> {
  const scores = await uas7Service.getUas7ScoresByPatient({ params: { patient_id: patientId } });
  const totals = weekTotals(scores ?? []);

  return {
    weeks: totals
      .slice(0, CHART_WEEKS)
      .reverse()
      .map((week) => ({ week: shortDay(week.end), score: week.uas })),
    rows: totals.map((week) => ({
      weekEnd: week.end,
      iss: week.iss,
      hss: week.hss,
      uas: week.uas,
      // The backend keeps no note on a week; the screen shows how many of its 7 days were scored instead.
      note: week.days < 7 ? `Chấm ${week.days}/7 ngày` : undefined,
    })),
  };
}

// --- Lesions -------------------------------------------------------------------------------------------------------------

export type HomeLesions = {
  /** The newest episode, or undefined when the patient has none. */
  episode?: { name: string; startedAt: string; photoCount: number; peakScore: number };
  sites: LesionSite[];
};

/** Colour of a milestone by its itch score (NRS 0–10): 7 and up red, 4 to 6 amber, below green. */
function milestoneTone(score: number): LesionMilestone['tone'] {
  if (score >= 7) return 'error';
  return score >= 4 ? 'warning' : 'success';
}

function photoScore(photo: LesionPhotoResponse): number {
  return photo.diem_ngua_nrs ?? 0;
}

function toMilestone(photo: LesionPhotoResponse, index: number): LesionMilestone {
  const score = photoScore(photo);
  return {
    label: photo.progression_stage?.trim() || `Ảnh ${index + 1}`,
    date: photo.captured_at ?? photo.created_at ?? '',
    score,
    tone: milestoneTone(score),
  };
}

function toSites(locations: LesionLocationResponse[], photos: LesionPhotoResponse[]): LesionSite[] {
  const byTime = [...photos].sort((a, b) => (a.captured_at ?? '').localeCompare(b.captured_at ?? ''));
  return locations.map((location) => ({
    name: location.body_location?.trim() || 'Chưa ghi vị trí',
    milestones: byTime.filter((photo) => photo.location_id === location.location_id).map(toMilestone),
  }));
}

/**
 * BS-25 with the backend: the newest lesion episode of the patient, its body locations and their photos. With the patient's
 * chronic (MAN) record the episodes of that record are asked for; without, the doctor's list of every episode is filtered
 * to the patient.
 */
export async function getHomeLesions(patientId: string, chronicRecordId?: string): Promise<HomeLesions> {
  const list = await lesionsService.getMyLesionEpisodes({
    query: chronicRecordId ? { chronic_record_id: chronicRecordId } : {},
  });
  const episodes = (list ?? [])
    .filter((episode: LesionEpisodeResponse) => String(episode.patient_id ?? '') === patientId)
    .sort((a, b) => (b.onset_at ?? b.created_at ?? '').localeCompare(a.onset_at ?? a.created_at ?? ''));
  const latest = episodes[0];
  if (!latest || latest.episode_id == null) {
    return { sites: [] };
  }

  const episodeId = String(latest.episode_id);
  const [locations, photos] = await Promise.all([
    lesionsService.getLesionLocations({ query: { episode_id: episodeId } }),
    lesionsService.getLesionPhotos({ query: { episode_id: episodeId } }),
  ]);
  const allPhotos = photos ?? [];

  return {
    episode: {
      name: latest.lesion_episode_name ?? '',
      startedAt: latest.onset_at ?? latest.created_at ?? '',
      photoCount: allPhotos.length,
      peakScore: allPhotos.reduce((peak, photo) => Math.max(peak, photoScore(photo)), 0),
    },
    sites: toSites(locations ?? [], allPhotos),
  };
}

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
