import { getSavedDraft } from '@/patient/api/intake';
import { dayPoints, scoreLevel, type DayKey, type DiaryEntry } from '@/patient/logic/uas7';
import { getApiBaseUrl } from '@/shared/api/client';
import * as profileService from '@/shared/api/services/profile';

// ASSUMPTION (blocker B2): the backend contract is not published yet, so this module is mock-only like `patient-intake.ts`.
// Fictional data only. The weekly UAS7 score is computed by the backend in the real product; the mock keeps a score that the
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
  /** Which day of the 7 today is (BN-60 "Ngày 4/7"). */
  dayNumber: number;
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
    entries: { ...week.entries },
    score: week.score,
    levelLabel: scoreLevel(week.score),
    sentToDoctor: true,
    previousWeeks: PREVIOUS_WEEKS,
    aas7Enabled: lesionType === 'angioedema' || lesionType === 'both',
  };
}

export async function getDiaryWeek(): Promise<DiaryWeek> {
  await wait(MOCK_LATENCY_MS);
  return snapshot();
}

/** Stores one day (today, or a missed day filled in afterwards) and returns the week with the score moved by its points. */
export async function saveDiaryDay(day: DayKey, entry: DiaryEntry): Promise<DiaryWeek> {
  await wait(MOCK_LATENCY_MS);
  const before = week.entries[day];
  week.score += dayPoints(entry) - (before ? dayPoints(before) : 0);
  week.entries[day] = entry;
  return snapshot();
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

/** The patient's records, or null when there are none yet (BN-70). Rejects when the read fails (BN-71). */
export async function getMyRecords(): Promise<MyRecords | null> {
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

/** Calls `listener` whenever the list changes (the tab bar badge follows "Đánh dấu đã đọc"). Returns the way to stop. */
export function subscribeNotifications(listener: () => void): () => void {
  notificationListeners.add(listener);
  return () => {
    notificationListeners.delete(listener);
  };
}

export async function listPatientNotifications(): Promise<PatientNotification[]> {
  await wait(MOCK_LATENCY_MS / 2);
  return notifications.map((item) => ({ ...item }));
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

export async function markAllRead(): Promise<void> {
  await wait(MOCK_LATENCY_MS / 2);
  notifications = notifications.map((item) => ({ ...item, unread: false }));
  notificationListeners.forEach((listener) => listener());
}
