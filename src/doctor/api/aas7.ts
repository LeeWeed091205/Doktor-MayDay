import { getApiBaseUrl } from '@/shared/api/client';
import type { Aas7DailyScoreResponse } from '@/shared/api/generated/schema';
import * as aas7Service from '@/shared/api/services/aas7';

/** A day of the AAS7 diary is scored 0 to 12; the week is the sum of its 7 days, 0 to 84. */
export const AAS_DAY_MAX = 12;
export const AAS_WEEK_MAX = 84;

export type Aas7Day = {
  /** 'YYYY-MM-DD'. */
  date: string;
  /** Absent when the patient did not log this day; the week total counts it as 0. */
  score?: number;
  swelling?: boolean;
  discomfort?: number;
  activityLimitation?: number;
  appearanceImpact?: number;
  overallSeverity?: number;
};

export type Aas7Week = {
  /** The last 7 days, oldest first, one entry per day whether it was logged or not. */
  days: Aas7Day[];
  total: number;
  /** How many of the 7 days the patient logged. */
  logged: number;
};

function isoDay(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** The 7 days ending today (device clock), oldest first. */
function lastSevenDays(now: Date): string[] {
  return Array.from({ length: 7 }, (_, index) => isoDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() - (6 - index))));
}

/** Fields the backend leaves empty come as `null`, so they are compared with `== null`. */
function fromDto(dto: Aas7DailyScoreResponse): Aas7Day | undefined {
  if (dto.tracking_date == null) {
    return undefined;
  }
  return {
    date: dto.tracking_date.slice(0, 10),
    score: dto.daily_aas_score ?? undefined,
    swelling: dto.has_swelling_episode ?? undefined,
    discomfort: dto.discomfort_level ?? undefined,
    activityLimitation: dto.activity_limitation ?? undefined,
    appearanceImpact: dto.appearance_impact ?? undefined,
    overallSeverity: dto.overall_severity ?? undefined,
  };
}

function toWeek(logged: Aas7Day[], now: Date): Aas7Week | undefined {
  const byDate = new Map(logged.map((day) => [day.date, day]));
  const days = lastSevenDays(now).map((date) => byDate.get(date) ?? { date });
  const entries = days.filter((day) => day.score !== undefined);
  if (entries.length === 0) {
    return undefined;
  }
  return { days, total: entries.reduce((sum, day) => sum + (day.score ?? 0), 0), logged: entries.length };
}

function mockDays(now: Date): Aas7Day[] {
  const scores = [4, 6, undefined, 9, 7, undefined, 5];
  return lastSevenDays(now).flatMap((date, index) => {
    const score = scores[index];
    return score === undefined
      ? []
      : [{ date, score, swelling: score > 6, discomfort: 2, activityLimitation: 1, appearanceImpact: 1, overallSeverity: 2 }];
  });
}

/**
 * AAS7_SCORE_LIST_PATIENT_SCORES · `GET /aas7-scores/patient/{patient_id}` with the last 7 days: the activity diary the
 * patient keeps at home (D3). Resolves to `undefined` when the patient logged none of the 7 days.
 */
export async function getAas7Week(patientId: string, now: Date = new Date()): Promise<Aas7Week | undefined> {
  if (!getApiBaseUrl()) {
    return toWeek(mockDays(now), now);
  }
  const dates = lastSevenDays(now);
  const dtos = await aas7Service.listAasScores({
    params: { patient_id: Number(patientId) },
    query: { from_date: dates[0], to_date: dates[6] },
  });
  return toWeek(
    dtos.map(fromDto).filter((day): day is Aas7Day => day !== undefined),
    now,
  );
}
