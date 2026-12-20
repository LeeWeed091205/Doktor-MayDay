import { toStoredDailyScore, updateDailyScore, type StoredDailyScore } from '@/doctor/api/uas7';
import { addDays, isEligibilityNoRecord, NoChronicRecordError, noOpenRecord, patientId, toRating, weekRange, ymd } from '@/patient/api/home';
import { dayPoints, scoreLevel, type DiaryEntry } from '@/patient/logic/uas7';
import { ApiError, getApiBaseUrl, isApiError } from '@/shared/api/client';
import type { Uas7CycleResponse, Uas7ScoreResponse } from '@/shared/api/generated/schema';
import { ResponseCode } from '@/shared/api/response-codes';
import * as uas7Service from '@/shared/api/services/uas7';

// Patient UAS7 history (P3) and 7-day cycles (P4). With EXPO_PUBLIC_API_URL it reads the backend; without it the module keeps
// fictional cycles and daily scores in memory and changes them like the server would.

export type Uas7CycleStatus = 'active' | 'done' | 'cancelled';

export const CYCLE_STATUS_LABELS: Record<Uas7CycleStatus, string> = {
  active: 'Đang theo dõi',
  done: 'Hoàn thành',
  cancelled: 'Đã huỷ',
};

export type Uas7Cycle = {
  id: string;
  /** 'YYYY-MM-DD' */
  startDate: string;
  endDate: string;
  /** "06–12/10" */
  rangeLabel: string;
  status: Uas7CycleStatus;
  statusLabel: string;
  /** Days of the 7 that count, out of 7. */
  validDays: number;
};

export type Uas7DailyPoint = {
  date: string;
  /** "dd/mm" */
  label: string;
  /** HSS + ISS of the day (0 to 6); null when the day has no score. */
  total: number | null;
};

export type Uas7History = {
  /** The last 28 days ending today (phone time), oldest first. */
  points: Uas7DailyPoint[];
  /** Newest first. */
  cycles: Uas7Cycle[];
  hasActiveCycle: boolean;
};

export type Uas7CycleDay = {
  date: string;
  dayNumber: number;
  /** "T2 06/10" */
  label: string;
  entry: DiaryEntry | null;
  total: number | null;
  /** The day has come (phone time) and the cycle is still running. */
  editable: boolean;
};

export type Uas7CycleDetail = {
  cycle: Uas7Cycle;
  days: Uas7CycleDay[];
  /** Out of 42. */
  total: number;
  levelLabel: string;
};

const MOCK_LATENCY_MS = 300;
const HISTORY_DAYS = 28;
const WEEKDAY_SHORT = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

const OVERLAPPING_KEY = 'UAS7_OVERLAPPING_CYCLE';
const INVALID_TRANSITION_KEY = 'UAS7_INVALID_CYCLE_STATUS_TRANSITION';
const OVERLAPPING_MESSAGE = 'Đang có chu kỳ theo dõi trùng thời gian. Hãy hoàn thành hoặc huỷ chu kỳ đó trước.';
const INVALID_TRANSITION_MESSAGE = 'Chu kỳ này đã kết thúc nên không đổi trạng thái được nữa.';

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** A 'YYYY-MM-DD' string as the phone's local midnight. */
function parseYmd(value: string): Date {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
}

function dayMonth(date: Date): string {
  return `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}`;
}

/** "T5 10/12" */
export function weekdayLabel(date: Date): string {
  return `${WEEKDAY_SHORT[date.getDay()]} ${dayMonth(date)}`;
}

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function toStatus(value: string | undefined | null): Uas7CycleStatus {
  if (value === 'HOAN_THANH') return 'done';
  if (value === 'HUY') return 'cancelled';
  return 'active';
}

const STATUS_TO_BACKEND: Record<Uas7CycleStatus, string> = {
  active: 'DANG_THEO_DOI',
  done: 'HOAN_THANH',
  cancelled: 'HUY',
};

function buildCycle(id: string, startDate: string, status: Uas7CycleStatus, validDays: number): Uas7Cycle {
  const start = parseYmd(startDate);
  return {
    id,
    startDate,
    endDate: ymd(addDays(start, 6)),
    rangeLabel: weekRange(start),
    status,
    statusLabel: CYCLE_STATUS_LABELS[status],
    validDays: Math.min(7, Math.max(0, validDays)),
  };
}

function fromBackendCycle(cycle: Uas7CycleResponse): Uas7Cycle {
  return buildCycle(
    String(cycle.cycle_id ?? ''),
    cycle.start_date ?? '',
    toStatus(cycle.cycle_status),
    cycle.eligible_day_count ?? 0,
  );
}

function scoreTotal(score: Uas7ScoreResponse): number {
  return score.total_score ?? (score.hss_score ?? 0) + (score.iss_score ?? 0);
}

function buildPoints(totals: Map<string, number>, today: Date): Uas7DailyPoint[] {
  const points: Uas7DailyPoint[] = [];
  for (let back = HISTORY_DAYS - 1; back >= 0; back--) {
    const day = addDays(today, -back);
    const date = ymd(day);
    points.push({ date, label: dayMonth(day), total: totals.get(date) ?? null });
  }
  return points;
}

function buildDetail(
  cycle: Uas7Cycle,
  entries: Map<string, DiaryEntry>,
  totals: Map<string, number>,
  today: Date,
): Uas7CycleDetail {
  const start = parseYmd(cycle.startDate);
  const todayKey = ymd(today);
  const days: Uas7CycleDay[] = [];
  let total = 0;
  for (let index = 0; index < 7; index++) {
    const day = addDays(start, index);
    const date = ymd(day);
    const entry = entries.get(date) ?? null;
    const dayTotal = entry ? (totals.get(date) ?? dayPoints(entry)) : null;
    total += dayTotal ?? 0;
    days.push({
      date,
      dayNumber: index + 1,
      label: weekdayLabel(day),
      entry,
      total: dayTotal,
      editable: date <= todayKey && cycle.status === 'active',
    });
  }
  return { cycle, days, total, levelLabel: scoreLevel(total) };
}

// ---- Public API ----

export async function getUas7History(): Promise<Uas7History> {
  return getApiBaseUrl() ? loadHistory() : mockHistory();
}

export async function createUas7Cycle(startDate: string): Promise<Uas7Cycle> {
  return getApiBaseUrl() ? createCycleOnBackend(startDate) : mockCreateCycle(startDate);
}

export async function getUas7CycleDetail(id: string): Promise<Uas7CycleDetail> {
  return getApiBaseUrl() ? loadCycleDetail(id) : mockCycleDetail(id);
}

export async function saveUas7CycleDay(cycleId: string, date: string, entry: DiaryEntry): Promise<Uas7CycleDetail> {
  return getApiBaseUrl() ? saveDayOnBackend(cycleId, date, entry) : mockSaveDay(cycleId, date, entry);
}

export async function setUas7CycleStatus(id: string, status: 'done' | 'cancelled'): Promise<Uas7Cycle> {
  return getApiBaseUrl() ? setStatusOnBackend(id, status) : mockSetStatus(id, status);
}

// ---- Backend ----

async function loadHistory(): Promise<Uas7History> {
  const patient = patientId();
  // No from_date / to_date: older backends fail on any date filter (BE-11), so the whole list is read and cut here.
  const [scores, cycles] = await Promise.all([
    uas7Service.getUas7ScoresByPatient({ params: { patient_id: patient } }),
    uas7Service.getUas7CyclesByPatient({ params: { patient_id: patient } }),
  ]);
  const totals = new Map<string, number>();
  for (const score of scores) {
    if (score.score_date != null) totals.set(score.score_date, scoreTotal(score));
  }
  // `eligible_day_count` only counts the scores tied to the cycle itself, so a day scored before the cycle was created does not
  // count (BE-14). Count the scored days inside the cycle's dates instead, the same way the cycle screen does.
  const list = cycles
    .map(fromBackendCycle)
    .map((cycle) => ({
      ...cycle,
      validDays: scores.filter(
        (score) => score.score_date != null && score.score_date >= cycle.startDate && score.score_date <= cycle.endDate,
      ).length,
    }))
    .sort((a, b) => b.startDate.localeCompare(a.startDate));
  return {
    points: buildPoints(totals, startOfDay(new Date())),
    cycles: list,
    hasActiveCycle: list.some((cycle) => cycle.status === 'active'),
  };
}

async function createCycleOnBackend(startDate: string): Promise<Uas7Cycle> {
  try {
    const created = await uas7Service.createUas7Cycle({
      params: { patient_id: patientId() },
      body: { start_date: startDate },
    });
    return fromBackendCycle(created);
  } catch (error) {
    if (isApiError(error, ResponseCode.CONFLICT)) {
      throw new ApiError(OVERLAPPING_MESSAGE, error.status, error.code, error.errorKey);
    }
    throw error;
  }
}

async function loadCycleDetail(id: string): Promise<Uas7CycleDetail> {
  const [detail, patientScores] = await Promise.all([
    uas7Service.getUas7CycleDetail({ params: { id } }),
    scoresOfPatient(),
  ]);
  const entries = new Map<string, DiaryEntry>();
  const totals = new Map<string, number>();
  const addLog = (log: Uas7ScoreResponse) => {
    if (log.score_date == null) return;
    entries.set(log.score_date, { papules: toRating(log.hss_score), itch: toRating(log.iss_score) });
    totals.set(log.score_date, scoreTotal(log));
  };
  for (const log of detail.logs ?? []) addLog(log);
  // The backend ties a score to the cycle that was running when it was written, and a day has only one score. A day scored
  // before this cycle was created (for example in a cycle that was then cancelled) is not among this cycle's logs, but it is
  // still the patient's score for that date, so it is shown here too (BE-14).
  const start = detail.start_date ?? '';
  const end = detail.end_date ?? '';
  for (const log of patientScores) {
    if (log.score_date != null && log.score_date >= start && log.score_date <= end && !entries.has(log.score_date)) {
      addLog(log);
    }
  }
  const cycle = fromBackendCycle({ ...detail, cycle_id: detail.cycle_id ?? id });
  const built = buildDetail(cycle, entries, totals, startOfDay(new Date()));
  // `eligible_day_count` only counts this cycle's own logs: count the days shown instead.
  built.cycle = { ...built.cycle, validDays: built.days.filter((day) => day.entry != null).length };
  return built;
}

async function scoresOfPatient(): Promise<Uas7ScoreResponse[]> {
  // No from_date / to_date (BE-11).
  return uas7Service.getUas7ScoresByPatient({ params: { patient_id: patientId() } });
}

/** The patient's saved score for `date`, whichever cycle it belongs to (a day has one score only). */
async function findStored(date: string): Promise<StoredDailyScore | null> {
  const log = (await scoresOfPatient()).find((item) => item.score_date === date);
  return log?.uas7_id == null ? null : toStoredDailyScore(log);
}

async function saveDayOnBackend(cycleId: string, date: string, entry: DiaryEntry): Promise<Uas7CycleDetail> {
  const scores = { hss: entry.papules, iss: entry.itch };
  const existing = await findStored(date);
  if (existing) {
    await updateDailyScore(existing, scores);
    return loadCycleDetail(cycleId);
  }

  let recordId: number | null;
  try {
    const eligibility = await uas7Service.checkUas7Eligibility();
    recordId = eligibility.active_record_id == null ? null : Number(eligibility.active_record_id);
  } catch (error) {
    throw isEligibilityNoRecord(error) ? new NoChronicRecordError(error) : error;
  }
  if (recordId == null) {
    throw noOpenRecord();
  }

  try {
    await uas7Service.createUas7Score({ body: { record_id: recordId, date, hss_score: scores.hss, iss_score: scores.iss } });
  } catch (error) {
    if (!isApiError(error, ResponseCode.CONFLICT)) {
      throw error;
    }
    // The record was open a moment ago, so either the day was scored elsewhere meanwhile (then it has a score now: update it),
    // or the day falls into another running cycle.
    const saved = await findStored(date);
    if (!saved) {
      throw new ApiError(OVERLAPPING_MESSAGE, error.status, error.code, OVERLAPPING_KEY);
    }
    await updateDailyScore(saved, scores);
  }
  return loadCycleDetail(cycleId);
}

async function setStatusOnBackend(id: string, status: 'done' | 'cancelled'): Promise<Uas7Cycle> {
  try {
    const updated = await uas7Service.updateUas7CycleStatus({
      params: { id },
      body: { cycle_status: STATUS_TO_BACKEND[status] },
    });
    return fromBackendCycle({ ...updated, cycle_id: updated.cycle_id ?? id });
  } catch (error) {
    if (isApiError(error, ResponseCode.INVALID_REQUEST)) {
      throw new ApiError(INVALID_TRANSITION_MESSAGE, error.status, error.code, INVALID_TRANSITION_KEY);
    }
    throw error;
  }
}

// ---- Mock ----

type MockCycle = { id: string; startDate: string; status: Uas7CycleStatus };
type MockState = { cycles: MockCycle[]; entries: Map<string, DiaryEntry>; nextId: number };

let mock: MockState | null = null;

/** Fictional pattern of wheals and itch for a day offset, so the chart is not flat. */
function fakeEntry(seed: number): DiaryEntry {
  const papules = ((seed * 5 + 1) % 4) as DiaryEntry['papules'];
  const itch = ((seed * 3 + 2) % 4) as DiaryEntry['itch'];
  return { papules, itch };
}

function mockState(): MockState {
  if (mock) return mock;
  const today = startOfDay(new Date());
  const entries = new Map<string, DiaryEntry>();
  const cycles: MockCycle[] = [
    { id: 'mock-3', startDate: ymd(addDays(today, -3)), status: 'active' },
    { id: 'mock-2', startDate: ymd(addDays(today, -10)), status: 'cancelled' },
    { id: 'mock-1', startDate: ymd(addDays(today, -17)), status: 'done' },
  ];
  // Active: every day up to today except one forgotten day. Cancelled: 3 days. Done: all 7.
  for (let back = 0; back <= 3; back++) {
    if (back !== 2) entries.set(ymd(addDays(today, -back)), fakeEntry(back));
  }
  for (let index = 0; index < 3; index++) entries.set(ymd(addDays(today, -10 + index)), fakeEntry(index + 4));
  for (let index = 0; index < 7; index++) entries.set(ymd(addDays(today, -17 + index)), fakeEntry(index + 8));
  mock = { cycles, entries, nextId: 4 };
  return mock;
}

function mockCycleOf(state: MockState, cycle: MockCycle): Uas7Cycle {
  const start = parseYmd(cycle.startDate);
  let valid = 0;
  for (let index = 0; index < 7; index++) {
    if (state.entries.has(ymd(addDays(start, index)))) valid++;
  }
  return buildCycle(cycle.id, cycle.startDate, cycle.status, valid);
}

function mockFind(state: MockState, id: string): MockCycle {
  const found = state.cycles.find((cycle) => cycle.id === id);
  if (!found) {
    throw new ApiError('Không tìm thấy chu kỳ.', 404, ResponseCode.RESOURCE_NOT_FOUND);
  }
  return found;
}

async function mockHistory(): Promise<Uas7History> {
  await wait(MOCK_LATENCY_MS);
  const state = mockState();
  const totals = new Map<string, number>();
  state.entries.forEach((entry, date) => totals.set(date, dayPoints(entry)));
  const cycles = state.cycles
    .map((cycle) => mockCycleOf(state, cycle))
    .sort((a, b) => b.startDate.localeCompare(a.startDate));
  return {
    points: buildPoints(totals, startOfDay(new Date())),
    cycles,
    hasActiveCycle: cycles.some((cycle) => cycle.status === 'active'),
  };
}

async function mockCreateCycle(startDate: string): Promise<Uas7Cycle> {
  await wait(MOCK_LATENCY_MS);
  const state = mockState();
  const endDate = ymd(addDays(parseYmd(startDate), 6));
  const overlaps = state.cycles.some(
    (cycle) =>
      cycle.status === 'active' && cycle.startDate <= endDate && ymd(addDays(parseYmd(cycle.startDate), 6)) >= startDate,
  );
  if (overlaps) {
    throw new ApiError(OVERLAPPING_MESSAGE, 409, ResponseCode.CONFLICT, OVERLAPPING_KEY);
  }
  const created: MockCycle = { id: `mock-${state.nextId++}`, startDate, status: 'active' };
  state.cycles.push(created);
  return mockCycleOf(state, created);
}

function mockDetail(state: MockState, cycle: MockCycle): Uas7CycleDetail {
  const totals = new Map<string, number>();
  state.entries.forEach((entry, date) => totals.set(date, dayPoints(entry)));
  return buildDetail(mockCycleOf(state, cycle), state.entries, totals, startOfDay(new Date()));
}

async function mockCycleDetail(id: string): Promise<Uas7CycleDetail> {
  await wait(MOCK_LATENCY_MS);
  const state = mockState();
  return mockDetail(state, mockFind(state, id));
}

async function mockSaveDay(cycleId: string, date: string, entry: DiaryEntry): Promise<Uas7CycleDetail> {
  await wait(MOCK_LATENCY_MS);
  const state = mockState();
  const cycle = mockFind(state, cycleId);
  state.entries.set(date, entry);
  return mockDetail(state, cycle);
}

async function mockSetStatus(id: string, status: 'done' | 'cancelled'): Promise<Uas7Cycle> {
  await wait(MOCK_LATENCY_MS);
  const state = mockState();
  const cycle = mockFind(state, id);
  if (cycle.status !== 'active') {
    throw new ApiError(INVALID_TRANSITION_MESSAGE, 400, ResponseCode.INVALID_REQUEST, INVALID_TRANSITION_KEY);
  }
  cycle.status = status;
  return mockCycleOf(state, cycle);
}
