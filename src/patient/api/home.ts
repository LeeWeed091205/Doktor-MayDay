import {
  acknowledgeNotification,
  deleteNotification,
  listNotifications,
  type NotificationItem,
} from '@/doctor/api/notifications';
import { toStoredDailyScore, updateDailyScore, type StoredDailyScore } from '@/doctor/api/uas7';
import { getSavedDraft } from '@/patient/api/intake';
import { getMyRecordList, type MyRecordList } from '@/patient/api/my-records';
import { DAY_KEYS, dayPoints, scoreLevel, type DayKey, type DiaryEntry, type Rating } from '@/patient/logic/uas7';
import { ApiError, getApiBaseUrl, isApiError } from '@/shared/api/client';
import type {
  RedAlertScreeningResponse,
  Uas7EligibilityResponse,
  Uas7ScoreResponse,
} from '@/shared/api/generated/schema';
import { ResponseCode } from '@/shared/api/response-codes';
import * as profileService from '@/shared/api/services/profile';
import * as triageService from '@/shared/api/services/triage';
import * as uas7Service from '@/shared/api/services/uas7';
import { getCurrentSession } from '@/shared/auth/session';

// With EXPO_PUBLIC_API_URL the UAS7 diary (getDiaryWeek, saveDiaryDay), the latest screening, the profile and the inbox read the backend; everything else
// here is still mock. Without the URL the module is mock-only: fictional data, and the mock keeps a weekly score that the
// "server" owns and moves it by the points of the day that is saved.

export type PreviousWeek = {
  /** "29/09–05/10" */
  range: string;
  levelLabel: string;
  score: number;
};

export type DiaryWeek = {
  /** "06–12/10" */
  weekLabel: string;
  /** Which day of the 7 today is (BN-60 "Ngày 4/7"). With the backend: `current_day_in_cycle` of the active cycle. */
  dayNumber: number;
  /** Today already has a score (BN-60 "Hôm nay bạn đã điền nhật ký"). With the backend: `scored_today`. */
  scoredToday: boolean;
  /** Index into DAY_KEYS of today. */
  todayIndex: number;
  entries: Partial<Record<DayKey, DiaryEntry>>;
  /** UAS7 of the week so far, out of 42. */
  score: number;
  levelLabel: string;
  sentToDoctor: boolean;
  previousWeeks: PreviousWeek[];
  /** AAS7 (BN-63) is offered only to a patient whose lesion type has angioedema (decision of the user, 2026-12-11). */
  aas7Enabled: boolean;
  /**
   * First day of this week (0 = Monday) that can still be filled in late: the start of the active cycle. The backend refuses
   * the days before it (BE-12), so no late entry is offered for them. Unset: every past day can be.
   */
  backfillFrom?: number;
};

export type AasEntry = {
  swelling: boolean;
  /** Which third of the day, when there was swelling. */
  period?: 'night' | 'day' | 'evening';
  physical?: 0 | 1 | 2 | 3;
  activity?: 0 | 1 | 2 | 3;
  appearance?: 0 | 1 | 2 | 3;
};

const MOCK_LATENCY_MS = 300;

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// The week of the design: Tuesday (T3) was forgotten, today is Thursday (T5), day 4 of 7, score 18 out of 42 (BN-62).
const week: { entries: Partial<Record<DayKey, DiaryEntry>>; score: number } = {
  entries: {
    T2: { papules: 2, itch: 2 },
    T4: { papules: 1, itch: 2 },
  },
  score: 18,
};

const PREVIOUS_WEEKS: PreviousWeek[] = [
  { range: '29/09–05/10', levelLabel: 'Trung bình', score: 24 },
  { range: '22–28/09', levelLabel: 'Nặng', score: 31 },
];

function snapshot(): DiaryWeek {
  const lesionType = getSavedDraft()?.lesionType;
  return {
    weekLabel: '06–12/10',
    dayNumber: 4,
    todayIndex: 3,
    scoredToday: week.entries.T5 !== undefined,
    entries: { ...week.entries },
    score: week.score,
    levelLabel: scoreLevel(week.score),
    sentToDoctor: true,
    previousWeeks: PREVIOUS_WEEKS,
    aas7Enabled: lesionType === 'angioedema' || lesionType === 'both',
  };
}

export async function getDiaryWeek(): Promise<DiaryWeek> {
  if (getApiBaseUrl()) {
    return loadDiaryWeek();
  }
  await wait(MOCK_LATENCY_MS);
  return snapshot();
}

/** Stores one day (today, or a missed day filled in afterwards) and returns the week with the score moved by its points. */
export async function saveDiaryDay(day: DayKey, entry: DiaryEntry): Promise<DiaryWeek> {
  if (getApiBaseUrl()) {
    return saveDiaryDayToBackend(day, entry);
  }
  await wait(MOCK_LATENCY_MS);
  const before = week.entries[day];
  week.score += dayPoints(entry) - (before ? dayPoints(before) : 0);
  week.entries[day] = entry;
  return snapshot();
}

// ---- UAS7 với backend (task 1.5) ----

/** What the diary screens show while the patient has no chronic record to score against. */
export const NO_CHRONIC_RECORD_MESSAGE = 'Bạn chưa có hồ sơ theo dõi mày đay mạn. Bác sĩ sẽ tạo hồ sơ sau lần khám.';

/** The patient has no active chronic (MAN) record yet, so the backend refuses UAS7 (409 UAS7_NO_ACTIVE_RECORD). */
export class NoChronicRecordError extends ApiError {
  constructor(source: ApiError) {
    super(source.message, source.status, source.code, source.errorKey);
    this.name = 'NoChronicRecordError';
  }
}

export function isNoChronicRecordError(error: unknown): error is NoChronicRecordError {
  return error instanceof NoChronicRecordError;
}

/** The eligibility check passed but named no open record: there is nothing to score against, the same as its 409. */
export function noOpenRecord(): NoChronicRecordError {
  return new NoChronicRecordError(new ApiError(NO_CHRONIC_RECORD_MESSAGE, 409, ResponseCode.CONFLICT));
}

const NO_ACTIVE_RECORD_KEY = 'UAS7_NO_ACTIVE_RECORD';
/**
 * A missed day before the start of the active 7-day cycle: the backend would open a new cycle for it, which overlaps the
 * active one (BE-12). Its own message speaks of cycles, so the diary says it in the patient's words.
 */
const OVERLAPPING_CYCLE_KEY = 'UAS7_OVERLAPPING_CYCLE';
const OVERLAPPING_CYCLE_MESSAGE = 'Ngày này nằm trước chu kỳ theo dõi hiện tại nên chưa điền bù được.';

/** Only known from UAS7_SCORE_GET_ELIGIBILITY: creating a score can fail with three conflicts that all look the same. */
export function isNoActiveRecord(error: unknown): error is ApiError {
  return error instanceof ApiError && error.errorKey === NO_ACTIVE_RECORD_KEY;
}

/**
 * A failed UAS7_SCORE_GET_ELIGIBILITY that means "no active MAN record". The backend sends no error_key, and this call has no
 * other conflict, so its 409 / 1005 is enough (deployed backend, 2026-12-19).
 */
export function isEligibilityNoRecord(error: unknown): error is ApiError {
  return isNoActiveRecord(error) || isApiError(error, ResponseCode.CONFLICT);
}

/** 'YYYY-MM-DD' of the phone's own calendar day. Not `toISOString()`, which is UTC and can move to another day. */
export function ymd(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

/** Monday 00:00 (phone time) of the week that holds `date`. */
export function mondayOf(date: Date): Date {
  const fromMonday = (date.getDay() + 6) % 7;
  return addDays(date, -fromMonday);
}

function dayMonth(date: Date): string {
  return `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}`;
}

/** "06–12/10" inside one month, "29/09–05/10" across two. */
export function weekRange(monday: Date): string {
  const sunday = addDays(monday, 6);
  if (monday.getMonth() === sunday.getMonth()) {
    return `${String(monday.getDate()).padStart(2, '0')}–${dayMonth(sunday)}`;
  }
  return `${dayMonth(monday)}–${dayMonth(sunday)}`;
}

/** How many earlier weeks "Các tuần trước" reads. */
const PREVIOUS_WEEK_COUNT = 4;

/** The scores read last by `score_date`, so saving a day knows whether to create or update it. */
let storedScores = new Map<string, StoredDailyScore>();
/** `active_record_id` of the last eligibility check: the record a new score belongs to. */
let activeRecordId: number | null = null;

export function patientId(): string {
  const personId = getCurrentSession()?.personId;
  if (personId == null) {
    throw new ApiError('Phiên đăng nhập không có mã bệnh nhân. Hãy đăng nhập lại.');
  }
  return String(personId);
}

async function loadDiaryWeek(now: Date = new Date()): Promise<DiaryWeek> {
  let eligibility: Uas7EligibilityResponse;
  try {
    eligibility = await uas7Service.checkUas7Eligibility();
  } catch (error) {
    throw isEligibilityNoRecord(error) ? new NoChronicRecordError(error) : error;
  }
  activeRecordId = eligibility.active_record_id == null ? null : Number(eligibility.active_record_id);

  // Only the 5 weeks toDiaryWeek looks at: from Monday 4 weeks back to this Sunday.
  // TODO(BE-11): the deployed backend fails (500 / 1012) when from_date / to_date are sent, so the whole list is read and cut here.
  const monday = mondayOf(now);
  const from = ymd(addDays(monday, -28));
  const to = ymd(addDays(monday, 6));
  const allScores = await uas7Service.getUas7ScoresByPatient({ params: { patient_id: patientId() } });
  const scores = allScores.filter((score) => score.score_date != null && score.score_date >= from && score.score_date <= to);
  return toDiaryWeek(scores, eligibility, monday, now);
}

function toDiaryWeek(
  scores: Uas7ScoreResponse[],
  eligibility: Uas7EligibilityResponse,
  monday: Date,
  now: Date,
): DiaryWeek {
  const stored = new Map<string, StoredDailyScore>();
  const byDate = new Map<string, Uas7ScoreResponse>();
  for (const score of scores) {
    if (score.score_date == null) continue;
    byDate.set(score.score_date, score);
    if (score.uas7_id != null) stored.set(score.score_date, toStoredDailyScore(score));
  }
  storedScores = stored;

  const entries: Partial<Record<DayKey, DiaryEntry>> = {};
  let total = 0;
  DAY_KEYS.forEach((key, index) => {
    const score = byDate.get(ymd(addDays(monday, index)));
    if (!score) return;
    entries[key] = { papules: toRating(score.hss_score), itch: toRating(score.iss_score) };
    total += score.total_score ?? 0;
  });

  const previousWeeks: PreviousWeek[] = [];
  for (let back = 1; back <= PREVIOUS_WEEK_COUNT; back++) {
    const start = addDays(monday, -7 * back);
    let sum = 0;
    let count = 0;
    for (let index = 0; index < 7; index++) {
      const score = byDate.get(ymd(addDays(start, index)));
      if (score) {
        sum += score.total_score ?? 0;
        count++;
      }
    }
    if (count > 0) {
      previousWeeks.push({ range: weekRange(start), levelLabel: scoreLevel(sum), score: sum });
    }
  }

  const todayIndex = (now.getDay() + 6) % 7;
  const lesionType = getSavedDraft()?.lesionType;
  // Without an open cycle (no score yet, or the backend's "today" is still before the cycle, BE-13) there is no
  // `current_day_in_cycle`: fall back to the day of the week.
  const cycleDay = eligibility.current_day_in_cycle;
  const dayNumber = cycleDay == null ? todayIndex + 1 : Math.min(7, Math.max(1, cycleDay));
  // The active cycle began `cycleDay - 1` days before today: only days from then on can be filled in late (BE-12).
  const backfillFrom = cycleDay == null ? undefined : Math.max(0, todayIndex - (Math.max(1, cycleDay) - 1));
  return {
    weekLabel: weekRange(monday),
    dayNumber,
    todayIndex,
    // Not `scored_today`: the backend counts "today" in its own time zone (UTC in Docker, BE-13), so from 00:00 to 07:00
    // in Vietnam it looks at yesterday. The score list is matched by the phone's own date, so it decides.
    scoredToday: entries[DAY_KEYS[todayIndex]] !== undefined,
    entries,
    score: total,
    levelLabel: scoreLevel(total),
    sentToDoctor: true,
    previousWeeks,
    aas7Enabled: lesionType === 'angioedema' || lesionType === 'both',
    backfillFrom,
  };
}

export function toRating(value: number | undefined): Rating {
  const rating = Math.min(3, Math.max(0, Math.round(value ?? 0)));
  return rating as Rating;
}

async function saveDiaryDayToBackend(day: DayKey, entry: DiaryEntry): Promise<DiaryWeek> {
  if (activeRecordId == null) {
    // Saving straight after a cold start: read the week first, which also checks the patient has a MAN record.
    await loadDiaryWeek();
  }
  const date = ymd(addDays(mondayOf(new Date()), DAY_KEYS.indexOf(day)));
  const scores = { hss: entry.papules, iss: entry.itch };

  const existing = storedScores.get(date);
  if (existing) {
    await updateDailyScore(existing, scores);
    return loadDiaryWeek();
  }
  if (activeRecordId == null) {
    throw noOpenRecord();
  }

  try {
    await uas7Service.createUas7Score({ body: { record_id: activeRecordId, date, hss_score: scores.hss, iss_score: scores.iss } });
  } catch (error) {
    if (!isApiError(error, ResponseCode.CONFLICT)) {
      throw error;
    }
    // Three conflicts look the same here, so read the week again to tell them apart. No open record: the read throws
    // NoChronicRecordError. Scored elsewhere (another phone, or the list was stale): the day has a score now, update it.
    // Neither: the day is before the running cycle.
    await loadDiaryWeek();
    const saved = storedScores.get(date);
    if (!saved) {
      throw new ApiError(OVERLAPPING_CYCLE_MESSAGE, error.status, error.code, OVERLAPPING_CYCLE_KEY);
    }
    await updateDailyScore(saved, scores);
  }
  return loadDiaryWeek();
}

// ---- Cảnh báo sàng lọc gần nhất trên trang chủ (task 4.4) ----

export type LatestScreening = {
  /** "13/12/2026": the day the screening was finished. */
  dateLabel: string;
  /** The answers point to a risk of anaphylaxis (G7). */
  atRisk: boolean;
  /** Number to call, from the backend's config; '' when it sent none (the screen then opens /emergency). */
  emergencyPhone: string;
};

function dateLabel(value: string | undefined): string {
  if (value == null) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return `${dayMonth(date)}/${date.getFullYear()}`;
}

function toLatestScreening(dto: RedAlertScreeningResponse): LatestScreening {
  return {
    dateLabel: dateLabel(dto.completed_at ?? dto.started_at),
    atRisk: dto.has_anaphylaxis_risk === true,
    emergencyPhone: dto.recommended_emergency_phone ?? dto.emergency_phone_number ?? '',
  };
}

/**
 * The patient's last finished red-alert screening (TRIAGE_LIST_RED_ALERTS), or null when there is none. The backend sorts
 * by `completed_at DESC`, which in Postgres puts unfinished screenings (null) first, so the newest finished one is picked here.
 */
export async function getLatestScreening(): Promise<LatestScreening | null> {
  if (!getApiBaseUrl()) {
    // The mock has no screening history: no warning on /today, as before.
    await wait(MOCK_LATENCY_MS / 2);
    return null;
  }
  const screenings = await triageService.listRedAlerts({ query: { patient_id: patientId() } });
  let latest: RedAlertScreeningResponse | null = null;
  for (const screening of screenings) {
    if (screening.completed_at == null) continue;
    if (latest?.completed_at == null || screening.completed_at > latest.completed_at) {
      latest = screening;
    }
  }
  return latest == null ? null : toLatestScreening(latest);
}

export type TodayOverview = {
  /** Questions of the chronic-condition record answered so far (BN-60 "3/10"). */
  recordDone: number;
  recordTotal: number;
  /** "Hẹn 24/10 · còn 6 ngày" */
  appointmentLine: string;
};

// ASSUMPTION: the appointment is a fixed sample, not a date counted from today, so the text matches the design.
export async function getTodayOverview(): Promise<TodayOverview> {
  await wait(MOCK_LATENCY_MS / 2);
  return { recordDone: 3, recordTotal: 10, appointmentLine: 'Hẹn 24/10 · còn 6 ngày' };
}

/** Which day of the 7 the AAS7 diary is on (BN-63 "NGÀY 2/7"). ASSUMPTION: a fixed sample, like the UAS7 week. */
export const AAS_DAY_NUMBER = 2;

let aasToday: AasEntry | null = null;

export async function getAasToday(): Promise<AasEntry | null> {
  await wait(MOCK_LATENCY_MS / 2);
  return aasToday;
}

export async function saveAasDay(entry: AasEntry): Promise<void> {
  await wait(MOCK_LATENCY_MS);
  aasToday = entry;
}

// ---- Hồ sơ (BN-64, BN-70, BN-71) ----

export type MyRecords = {
  hisCode: string;
  diagnosis: string;
  /** "BS. Nguyễn Văn An · tái khám 24/10" */
  doctorLine: string;
  /** "Đang khai 3/10 · lưu 09:41" */
  draftLine: string;
  /** "Tuần này 3/7 ngày" */
  diaryLine: string;
  photosLine: string;
  appointmentLine: string;
  sentLine: string;
};

/** What the mock answers with: records, an empty list (BN-70) or a failed read (BN-71). */
export type RecordsScenario = 'data' | 'empty' | 'error';

let recordsScenario: RecordsScenario = 'data';

/** Dev page switch (`src/app/dev/patient.tsx`) to look at the three states of the Hồ sơ tab. */
export function setRecordsScenario(next: RecordsScenario): void {
  recordsScenario = next;
}

/**
 * The patient's records, or null when there are none yet (BN-70). Rejects when the read fails (BN-71). With the backend:
 * the list of src/patient/api/my-records.ts (task 6.6).
 */
export async function getMyRecords(): Promise<MyRecords | MyRecordList | null> {
  if (getApiBaseUrl()) return getMyRecordList();
  await wait(MOCK_LATENCY_MS);
  if (recordsScenario === 'error') {
    throw new Error('records unavailable');
  }
  if (recordsScenario === 'empty') {
    return null;
  }
  const days = Object.keys(week.entries).length;
  return {
    hisCode: 'DL-2026-04127',
    diagnosis: 'Mày đay mạn tính',
    doctorLine: 'BS. Nguyễn Văn An · tái khám 24/10',
    draftLine: 'Đang khai 3/10 · lưu 09:41',
    diaryLine: `Tuần này ${days}/7 ngày`,
    photosLine: '9 ảnh · 3 lần khám',
    appointmentLine: '24/10/2026 · 08:30',
    sentLine: 'Mày đay cấp · 02/09/2026',
  };
}

// ---- Lịch hẹn tái khám (BN-68) ----

export type PrepItem = { id: string; label: string; done: boolean; detail: string };

export type Appointment = {
  /** "TH 10" */
  monthLabel: string;
  day: string;
  /** "Thứ Bảy · 08:30" */
  whenLine: string;
  doctor: string;
  place: string;
  prep: PrepItem[];
  previous: { label: string; date: string }[];
};

// ASSUMPTION: the documents have no appointment entity yet (the design calls BN-68 "màn đề xuất, chờ chốt"), so this is a sample.
export async function getAppointment(): Promise<Appointment> {
  await wait(MOCK_LATENCY_MS);
  const days = Object.keys(week.entries).length;
  return {
    monthLabel: 'TH 10',
    day: '24',
    whenLine: 'Thứ Bảy · 08:30',
    doctor: 'BS. Nguyễn Văn An',
    place: 'Phòng khám Mày đay · Tầng 2',
    prep: [
      { id: 'b9', label: 'B.9 Tuân thủ & đáp ứng', done: false, detail: 'Chưa làm' },
      { id: 'b10', label: 'B.10 Ảnh lần khám này', done: false, detail: 'Chưa làm' },
      { id: 'uas7', label: 'UAS7 tuần này', done: false, detail: `${days}/7 ngày` },
    ],
    previous: [
      { label: 'Tái khám lần 2', date: '28/07/2026' },
      { label: 'Khám lần đầu', date: '12/06/2026' },
    ],
  };
}

// ---- Thông báo (BN-65) ----

/** 'reminder' shows under "Nhắc nhập", 'doctor' under "Từ bác sĩ"; 'info' only under "Tất cả". */
export type PatientNotificationKind = 'reminder' | 'doctor' | 'info';
export type PatientNotificationTone = 'peach' | 'primary' | 'success' | 'neutral';

export type PatientNotification = {
  id: string;
  kind: PatientNotificationKind;
  tone: PatientNotificationTone;
  /** Name of an `AntIcon`. */
  icon: 'BellFilled' | 'MessageFilled' | 'CalendarFilled' | 'CheckCircleFilled' | 'SyncOutlined';
  title: string;
  body: string;
  time: string;
  unread: boolean;
};

let notifications: PatientNotification[] = [
  { id: 'n1', kind: 'reminder', tone: 'peach', icon: 'BellFilled', title: 'Đến giờ điền nhật ký UAS7', body: 'Ngày 4/7 · mất khoảng 1 phút', time: '21:00', unread: true },
  { id: 'n2', kind: 'doctor', tone: 'primary', icon: 'MessageFilled', title: 'Bác sĩ đã nhận hồ sơ', body: 'Bạn có tin nhắn mới trong hồ sơ. Mở app để xem.', time: '09:12', unread: true },
  { id: 'n3', kind: 'reminder', tone: 'success', icon: 'CalendarFilled', title: 'Sắp đến lịch tái khám', body: 'Trả lời mục B.9 trước buổi khám', time: 'Hôm qua', unread: false },
  { id: 'n4', kind: 'info', tone: 'success', icon: 'CheckCircleFilled', title: 'Đã lưu ngày T4', body: 'Nhật ký UAS7', time: '15/10', unread: false },
  { id: 'n5', kind: 'info', tone: 'neutral', icon: 'SyncOutlined', title: 'Đã đồng bộ 3 câu trả lời', body: 'Gửi khi có mạng trở lại', time: '14/10', unread: false },
];

const notificationListeners = new Set<() => void>();

/**
 * Calls `listener` whenever the app changes the list (read, delete, "Đánh dấu đã đọc"), so the tab bar badge follows.
 * The backend has no push here: changes made elsewhere show when the tab bar reads the list again on a tab change.
 * Returns the way to stop.
 */
export function subscribeNotifications(listener: () => void): () => void {
  notificationListeners.add(listener);
  return () => {
    notificationListeners.delete(listener);
  };
}

function notifyNotificationListeners() {
  notificationListeners.forEach((listener) => listener());
}

/** Kind, tone and icon of a row by the backend type (`appointment | lab_result | general`). */
const KIND_BY_TYPE: Record<string, Pick<PatientNotification, 'kind' | 'tone' | 'icon'>> = {
  appointment: { kind: 'reminder', tone: 'success', icon: 'CalendarFilled' },
  lab_result: { kind: 'doctor', tone: 'primary', icon: 'MessageFilled' },
  general: { kind: 'info', tone: 'neutral', icon: 'BellFilled' },
};

/** The doctor's map of `/notifications` (time label, read flag), shaped for the patient rows of BN-65. */
function toPatientNotification(item: NotificationItem): PatientNotification {
  return {
    id: item.id,
    ...(KIND_BY_TYPE[item.type] ?? KIND_BY_TYPE.general),
    title: item.title,
    body: item.body ?? '',
    time: item.sourceTime,
    unread: item.unread,
  };
}

/** NOTIFICATIONS_GET_NOTIFICATION with the backend (newest page); the mock list without it. */
export async function listPatientNotifications(): Promise<PatientNotification[]> {
  if (getApiBaseUrl()) {
    const { items } = await listNotifications();
    return items.map(toPatientNotification);
  }
  await wait(MOCK_LATENCY_MS / 2);
  return notifications.map((item) => ({ ...item }));
}

/** Tapping a row: NOTIFICATION_SET_READ_NOTIFICATION with the backend. Safe to call on a read one. */
export async function markNotificationRead(id: string): Promise<void> {
  if (getApiBaseUrl()) {
    await acknowledgeNotification(id);
  } else {
    await wait(MOCK_LATENCY_MS / 2);
    notifications = notifications.map((item) => (item.id === id ? { ...item, unread: false } : item));
  }
  notifyNotificationListeners();
}

/** "Xoá" on a row: NOTIFICATION_DELETE_NOTIFICATION with the backend. */
export async function deletePatientNotification(id: string): Promise<void> {
  if (getApiBaseUrl()) {
    await deleteNotification(id);
  } else {
    await wait(MOCK_LATENCY_MS / 2);
    notifications = notifications.filter((item) => item.id !== id);
  }
  notifyNotificationListeners();
}

// ---- Cá nhân (BN-66), cài đặt thông báo (BN-67), đăng xuất (BN-69) ----

export type PatientProfile = {
  fullName: string;
  /**
   * Phone with the middle hidden, then the HIS code: "0912 ••• 421 · DL-2026-04127". With the backend the second part is
   * the health insurance number, when there is one.
   */
  contactLine: string;
  /** '' when unknown: the screen hides the row. */
  birthYear: string;
  /** "Nam" or "Nữ"; '' when unknown: the screen hides the row. */
  gender: string;
  /** The address comes from the HIS and cannot be edited here. '' when unknown: the screen hides the row. */
  addressLine: string;
  /** Link of the uploaded avatar (`avatar_url`); absent when there is none, and always in the mock. */
  avatarUrl?: string;
};

/** "0912345678" -> "0912 ••• 678". A number too short to mask is shown as it is. */
function maskPhone(phone: string): string {
  return phone.length < 8 ? phone : `${phone.slice(0, 4)} ••• ${phone.slice(-3)}`;
}

/** The backend stores the gender without diacritics: "Nam" or "Nu". */
function genderLabel(gender: string | undefined): string {
  if (gender === 'Nam') return 'Nam';
  if (gender === 'Nu') return 'Nữ';
  return '';
}

/** PROFILE_PERSON_GET and PROFILE_PATIENT_GET with the backend; the mock below without it. */
export async function getMyProfile(): Promise<PatientProfile> {
  if (getApiBaseUrl()) {
    const [person, patient] = await Promise.all([
      profileService.getPersonProfile(),
      profileService.getPatientProfile(),
    ]);
    const contact = [maskPhone(person.phone_number ?? ''), patient.health_insurance_number ?? ''];
    const address = [person.street_address, person.ward_commune, person.province_city];
    return {
      fullName: person.full_name ?? '',
      contactLine: contact.filter(Boolean).join(' · '),
      // `date_of_birth` of PROFILE_PERSON_GET is the year of birth, not a date.
      birthYear: person.date_of_birth ? String(person.date_of_birth) : '',
      gender: genderLabel(person.gender),
      addressLine: address.filter((part) => part?.trim()).join(', '),
      avatarUrl: person.avatar_url || undefined,
    };
  }

  await wait(MOCK_LATENCY_MS / 2);
  return {
    fullName: 'Nguyễn Thị M.',
    contactLine: '0912 ••• 421 · DL-2026-04127',
    birthYear: '1991',
    gender: 'Nữ',
    addressLine: 'Từ HIS · chỉ đọc',
  };
}

/** The reminder times of BN-67; the design shows 21:00, the others are the choices offered (ASSUMPTION). */
export const REMINDER_TIMES = ['19:00', '20:00', '21:00', '22:00'] as const;
export type ReminderTime = (typeof REMINDER_TIMES)[number];

export type PatientSettings = {
  diaryReminder: boolean;
  reminderTime: ReminderTime;
  visitReminder: boolean;
  doctorNews: boolean;
  /** BN-66 "Cỡ chữ lớn": only remembered, the app's text size does not change yet (ASSUMPTION, nobody asked for it). */
  largeText: boolean;
};

// "Cảnh báo an toàn" is not a setting: it is always on, so it has no field and cannot be saved.
let settings: PatientSettings = {
  diaryReminder: true,
  reminderTime: '21:00',
  visitReminder: true,
  doctorNews: true,
  largeText: false,
};

export async function getNotificationSettings(): Promise<PatientSettings> {
  await wait(MOCK_LATENCY_MS / 2);
  return { ...settings };
}

export async function saveNotificationSettings(patch: Partial<PatientSettings>): Promise<PatientSettings> {
  await wait(MOCK_LATENCY_MS / 2);
  settings = { ...settings, ...patch };
  return { ...settings };
}

/** Answers from the mock server: how many answers were waiting to be sent when the patient asked to sign out. */
export async function getPendingCount(): Promise<number> {
  await wait(MOCK_LATENCY_MS / 2);
  return pendingAnswers;
}

let pendingAnswers = 2;

/** "Đồng bộ rồi đăng xuất": pretends to send the waiting answers. */
export async function syncPending(): Promise<{ synced: number }> {
  await wait(MOCK_LATENCY_MS);
  const synced = pendingAnswers;
  pendingAnswers = 0;
  return { synced };
}

/** "Đánh dấu đã đọc": the backend has no "read all", so each unread notification is set read, as the doctor inbox does. */
export async function markAllRead(): Promise<void> {
  if (getApiBaseUrl()) {
    const unread = (await listPatientNotifications()).filter((item) => item.unread);
    try {
      await Promise.all(unread.map((item) => acknowledgeNotification(item.id)));
    } finally {
      notifyNotificationListeners();
    }
    return;
  }
  await wait(MOCK_LATENCY_MS / 2);
  notifications = notifications.map((item) => ({ ...item, unread: false }));
  notifyNotificationListeners();
}
