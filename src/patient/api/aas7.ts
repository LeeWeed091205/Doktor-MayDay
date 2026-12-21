/**
 * The AAS7 angioedema diary of the patient (BN-63), one record a day. With the backend it goes through `/aas7-scores`
 * (API Design); without a URL it runs on a store in memory.
 */
import { addDays, patientId, ymd } from '@/patient/api/home';
import { getApiBaseUrl, isApiError } from '@/shared/api/client';
import type { Aas7DailyScoreResponse, AasScoreResponse } from '@/shared/api/generated/schema';
import { ResponseCode } from '@/shared/api/response-codes';
import * as aas7Service from '@/shared/api/services/aas7';

export type AasScale = 0 | 1 | 2 | 3;

/** The thirds of the day the screen offers. The backend keeps the label itself as `onset_at`. */
export const AAS_PERIODS = [
  { value: 'night', label: '0h – 8h' },
  { value: 'day', label: '8h – 16h' },
  { value: 'evening', label: '16h – 0h' },
] as const;

export type AasPeriod = (typeof AAS_PERIODS)[number]['value'];

export type AasEntry = {
  swelling: boolean;
  /** Which third of the day; this and the four scores are answered only when there was swelling. */
  period?: AasPeriod;
  physical?: AasScale;
  activity?: AasScale;
  appearance?: AasScale;
  overall?: AasScale;
};

export type AasDiary = {
  /** Which day of the 7 today is, counted from the first day logged in the last 7 days (1 when none is). */
  dayNumber: number;
  /** What today already holds, so the screen opens filled in and saving changes it. */
  today?: AasEntry & { id: string };
};

/** A row under either naming: the list says `aas7_score_id` and `onset_time`, the write answers `aas_id` and `onset_at`. */
type AasRow = Aas7DailyScoreResponse & AasScoreResponse;

const MOCK_LATENCY_MS = 300;
const mockDays = new Map<string, AasEntry>([[ymd(addDays(new Date(), -1)), { swelling: false }]]);

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Days from 'YYYY-MM-DD' to `now`, both read as calendar days of the phone. */
function daysSince(date: string, now: Date): number {
  const [year, month, day] = date.split('-').map(Number);
  return Math.round((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(year, month - 1, day)) / 86_400_000);
}

function dayNumberOf(dates: string[], now: Date): number {
  const first = [...dates].sort()[0];
  return first === undefined ? 1 : Math.min(7, Math.max(1, daysSince(first, now) + 1));
}

function toScale(value: number | null | undefined): AasScale | undefined {
  return value === 0 || value === 1 || value === 2 || value === 3 ? value : undefined;
}

/** Fields the backend leaves empty come as `null`, so they are compared with `== null`. */
function toEntry(row: AasRow): AasEntry {
  if (!row.has_swelling_episode) {
    return { swelling: false };
  }
  const onset = row.onset_time ?? row.onset_at;
  return {
    swelling: true,
    period: AAS_PERIODS.find((period) => period.label === onset)?.value,
    physical: toScale(row.discomfort_level),
    activity: toScale(row.activity_limitation),
    appearance: toScale(row.appearance_impact),
    overall: toScale(row.overall_severity),
  };
}

/** The rows of the last 7 days, today included. */
async function readRows(now: Date): Promise<AasRow[]> {
  const rows = await aas7Service.listAasScores({
    params: { patient_id: Number(patientId()) },
    query: { from_date: ymd(addDays(now, -6)), to_date: ymd(now) },
  });
  return rows as AasRow[];
}

function todayRow(rows: AasRow[], now: Date): (AasRow & { id: string }) | undefined {
  const row = rows.find((candidate) => candidate.tracking_date?.slice(0, 10) === ymd(now));
  const id = row?.aas7_score_id ?? row?.aas_id;
  return row === undefined || id == null ? undefined : { ...row, id: String(id) };
}

export async function getAasDiary(now: Date = new Date()): Promise<AasDiary> {
  if (!getApiBaseUrl()) {
    await wait(MOCK_LATENCY_MS / 2);
    const from = ymd(addDays(now, -6));
    const entry = mockDays.get(ymd(now));
    return {
      dayNumber: dayNumberOf([...mockDays.keys()].filter((date) => date >= from), now),
      today: entry && { ...entry, id: ymd(now) },
    };
  }
  const rows = await readRows(now);
  const today = todayRow(rows, now);
  return {
    dayNumber: dayNumberOf(
      rows.flatMap((row) => (row.tracking_date ? [row.tracking_date.slice(0, 10)] : [])),
      now,
    ),
    today: today && { ...toEntry(today), id: today.id },
  };
}

/** The body fields of one day. A day without swelling sends none of the scores nor the time. */
function toBody(entry: AasEntry) {
  if (!entry.swelling) {
    return { has_swelling_episode: false };
  }
  return {
    has_swelling_episode: true,
    onset_at: AAS_PERIODS.find((period) => period.value === entry.period)?.label,
    discomfort_level: entry.physical,
    activity_limitation: entry.activity,
    appearance_impact: entry.appearance,
    overall_severity: entry.overall,
  };
}

/** Saves today: `id` is the record today already has (from `getAasDiary`), without it a new one is created. */
export async function saveAasDay(entry: AasEntry, id?: string, now: Date = new Date()): Promise<void> {
  if (!getApiBaseUrl()) {
    await wait(MOCK_LATENCY_MS);
    mockDays.set(ymd(now), entry);
    return;
  }
  const body = toBody(entry);
  if (id !== undefined) {
    await aas7Service.updateAasScore({ params: { aas7_score_id: Number(id) }, body });
    return;
  }
  try {
    await aas7Service.createAasScore({ body: { ...body, date: ymd(now) } });
  } catch (error) {
    // Today was saved meanwhile (another phone, or an answer that got lost): change that record instead.
    if (!isApiError(error, ResponseCode.CONFLICT)) {
      throw error;
    }
    const today = todayRow(await readRows(now), now);
    if (!today) {
      throw error;
    }
    await aas7Service.updateAasScore({ params: { aas7_score_id: Number(today.id) }, body });
  }
}
