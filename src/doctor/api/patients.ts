import {
  isRecordClosed,
  recordCode,
  RECORD_TYPE_LABEL,
  toRecordStatus,
  toRecordType,
  type RecordType,
} from '@/doctor/api/medical-records';
import { toStoredDailyScore, type StoredDailyScore } from '@/doctor/api/uas7';
import { ApiError, getApiBaseUrl } from '@/shared/api/client';
import type { DoctorPatientDetailResponse, DoctorPatientSummaryResponse } from '@/shared/api/generated/schema';
import * as doctorPatientService from '@/shared/api/services/doctor-patient';
import * as lesionsService from '@/shared/api/services/lesions';
import * as medicalRecordsService from '@/shared/api/services/medical-records';
import * as uas7Service from '@/shared/api/services/uas7';
import { occupationLabel } from '@/shared/constants/occupations';

// Search and patient detail use `/doctor/patients/**` (BS-20, BS-23). The backend has no endpoint to create a patient
// as a doctor and no HIS lookup yet (BE-3, docs/tasks/BE-requests.md), so `createPatient` and `lookupHis` stay mock-only.
export type PatientGender = 'female' | 'male';

/** What a search result card (BS-20) needs. */
export type PatientSummary = {
  id: string;
  /** Hospital patient ID, e.g. "BN-000123". */
  code: string;
  name: string;
  /** Not sent by the backend to a doctor (BE-3): the screens leave it out. */
  gender?: PatientGender;
  /** ISO 8601 date (yyyy-mm-dd). The backend only sends the year (`birthYear`) to a doctor. */
  birthDate?: string;
  /** Year of birth, when the date itself is unknown. */
  birthYear?: number;
  /** Masked on the device, e.g. "0912 ••• 456". */
  phoneMasked?: string;
  /** ISO 8601 date-time. Not sent by the backend to a doctor (BE-3). */
  createdAt?: string;
};

export type PatientHistoryItem = {
  recordId: string;
  /** What the timeline shows instead of `recordId` when the id is not what the doctor reads ("HS-3" for record 3). */
  code?: string;
  /** ISO 8601 date. */
  date: string;
  status: 'in_progress' | 'completed';
  summary: string;
  doctor: string;
};

export type UasWeek = { week: string; score: number };

/** One day of a UAS7 week, as the patient noted it (ISS = itch, HSS = wheals, 0-3 each). */
export type UasDay = StoredDailyScore & {
  /** 'YYYY-MM-DD'. */
  date: string;
  iss: number;
  hss: number;
};

export type UasRow = {
  /** The scored days of the week, oldest first; absent in the old sample rows. */
  days?: UasDay[];
  /** First and last day of the cycle ('YYYY-MM-DD'); the last scored day when the backend has no cycle for the week. */
  weekStart?: string;
  weekEnd: string;
  iss: number;
  hss: number;
  uas: number;
  note: string;
  /** State of the cycle in words ("Đang theo dõi", "Hoàn thành", "Đã huỷ"); absent without a cycle. */
  status?: string;
};

/** `score` is the highest NRS (0-10) of the photo; the backend may not send it, then the screen leaves it out. */
export type LesionMilestone = {
  label: string;
  date: string;
  score?: number;
  tone: 'warning' | 'error' | 'success';
  /** Short-lived storage link of the photo (about 15 minutes); absent when the backend sent none. */
  imageUrl?: string;
};

export type LesionSite = { name: string; milestones: LesionMilestone[] };

/** Full profile for BS-23..BS-25. Everything beyond the summary is optional: a new patient has no history yet. */
/** The record the patient has open, from `current_record` of `GET /doctor/patients/{id}`; every field may be missing. */
export type PatientCurrentRecord = {
  type?: RecordType;
  /** Number of the latest visit, 1 for the first. */
  visitNumber?: number;
  /** ISO 8601 date of the latest visit. */
  visitDate?: string;
  latestUas7?: number;
  latestUct?: number;
  latestDlqi?: number;
};

export type Patient = PatientSummary & {
  phone?: string;
  /** ISO 8601 date. */
  insuranceUntil?: string;
  insuranceNumber?: string;
  /** Street, ward and province in one line. */
  address?: string;
  /** The label of the occupation, never the backend's code. */
  occupation?: string;
  ethnicity?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  avatarUrl?: string;
  currentRecord?: PatientCurrentRecord;
  diseases?: string[];
  recordCount?: number;
  latestUas7?: number;
  diseaseWeeks?: number;
  history?: PatientHistoryItem[];
  uasWeeks?: UasWeek[];
  uasRows?: UasRow[];
  lesionEpisode?: { startedAt: string; photoCount: number; peakScore?: number };
  lesionSites?: LesionSite[];
};

export type NewPatientInput = {
  /** Hospital patient ID typed or fetched from the HIS (BS-22). */
  code: string;
  name: string;
  phone: string;
  /** ISO 8601 date (yyyy-mm-dd). */
  birthDate: string;
  gender: PatientGender;
  nationalId?: string;
};

export type HisPatient = {
  code: string;
  name: string;
  birthDate: string;
  gender: PatientGender;
  phone: string;
  /** Time of the sync shown as "Đã đồng bộ từ HIS lúc …". */
  syncedAt: string;
};

export type PatientSearchMode = 'name' | 'phone';

export type PatientsResult = {
  source: 'mock' | 'http';
  items: PatientSummary[];
};

/** `ApiError` only carries message and status; the patient screens need a little more (BS-20 error, BS-22 duplicate). */
export class PatientApiError extends ApiError {
  /** Trace ID of the failed request. */
  readonly traceId?: string;
  /** BS-22: the patient who already owns the phone number (or the code). */
  readonly existing?: { id: string; code: string; name: string };

  constructor(
    message: string,
    status: number,
    details: { traceId?: string; existing?: { id: string; code: string; name: string } } = {},
  ) {
    super(message, status);
    this.name = 'PatientApiError';
    this.traceId = details.traceId;
    this.existing = details.existing;
  }
}

/** Mock scenarios, picked from the dev screen `/dev/patients`. They only affect the mock branch. */
export type PatientsScenario = 'normal' | 'error';

// Local on purpose: the UI helper `searchKey` lives in components/worklist and imports types from the worklist API.
function normalizeText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

function digitsOnly(text: string): string {
  return text.replace(/\D/g, '');
}

/** "0912345456" becomes "0912 ••• 456". */
function maskPhone(phone: string): string {
  const digits = digitsOnly(phone);
  return `${digits.slice(0, 4)} ••• ${digits.slice(-3)}`;
}

type MockPatient = Patient & { phone: string };

function toSummary(patient: MockPatient): PatientSummary {
  return {
    id: patient.id,
    code: patient.code,
    name: patient.name,
    gender: patient.gender,
    birthDate: patient.birthDate,
    phoneMasked: patient.phoneMasked,
    createdAt: patient.createdAt,
  };
}

// Fictional data only: never put real patient information here. No one uses 0987 654 321 (BS-21 "not found").
function createMockPatients(): MockPatient[] {
  return [
    {
      id: 'p-123',
      code: 'BN-000123',
      name: 'Trần Thị Bình',
      gender: 'female',
      birthDate: '1992-05-12',
      phone: '0912345456',
      phoneMasked: '0912 ••• 456',
      createdAt: '2025-11-20T08:30:00.000Z',
      insuranceUntil: '2026-12-31',
      insuranceNumber: 'DN4010123456789',
      address: '12 Nguyễn Trãi, Phường Thượng Đình, Hà Nội',
      occupation: 'Cán bộ công chức',
      ethnicity: 'Kinh',
      emergencyContactName: 'Trần Văn An (chồng)',
      emergencyContactPhone: '0912345999',
      currentRecord: { type: 'MAN', visitNumber: 3, visitDate: '2026-11-20', latestUas7: 14, latestUct: 9, latestDlqi: 6 },
      diseases: ['CSU', 'Da vẽ nổi'],
      recordCount: 3,
      latestUas7: 24,
      diseaseWeeks: 16,
      history: [
        {
          recordId: 'HS-2026-00412',
          date: '2026-10-09',
          status: 'in_progress',
          summary: 'Mày đay mạn · Tái khám lần 2 · Đã điền 2/10 bước',
          doctor: 'BS. Nguyễn Văn An',
        },
        {
          recordId: 'HS-2026-00301',
          date: '2026-08-12',
          status: 'completed',
          summary: 'CSU kiểm soát kém (UCT 6). Tăng kháng H1 lên 4 lần liều. Hẹn 8 tuần.',
          doctor: 'BS. Nguyễn Văn An',
        },
        {
          recordId: 'HS-2026-00188',
          date: '2026-06-03',
          status: 'completed',
          summary: 'Khám lần đầu. CSU + da vẽ nổi (+). Kháng H1 liều chuẩn.',
          doctor: 'BS. Lê Minh Hà',
        },
      ],
      uasWeeks: [
        { week: 'T1', score: 34 },
        { week: 'T2', score: 30 },
        { week: 'T3', score: 26 },
        { week: 'T4', score: 21 },
        { week: 'T5', score: 18 },
        { week: 'T6', score: 24 },
        { week: 'T7', score: 14 },
        { week: 'T8', score: 9 },
      ],
      uasRows: [
        { weekEnd: '2026-10-02', iss: 10, hss: 14, uas: 24, note: 'Nổi nhiều sau khi dùng ibuprofen' },
        { weekEnd: '2026-09-25', iss: 7, hss: 11, uas: 18, note: '—' },
        { weekEnd: '2026-09-18', iss: 9, hss: 12, uas: 21, note: 'Thiếu 1 ngày ghi nhận' },
      ],
      lesionEpisode: { startedAt: '2026-09-14', photoCount: 3, peakScore: 8 },
      lesionSites: [
        {
          name: 'Cẳng tay trái',
          milestones: [
            { label: 'Khởi phát', date: '2026-09-14', score: 4, tone: 'warning' },
            { label: 'Đỉnh', date: '2026-09-21', score: 8, tone: 'error' },
            { label: 'Bình thường', date: '2026-10-05', score: 1, tone: 'success' },
          ],
        },
        {
          name: 'Lưng',
          milestones: [
            { label: 'Khởi phát', date: '2026-09-16', score: 3, tone: 'warning' },
            { label: 'Đỉnh', date: '2026-09-23', score: 6, tone: 'error' },
            { label: 'Bình thường', date: '2026-10-06', score: 1, tone: 'success' },
          ],
        },
        {
          name: 'Mi mắt',
          milestones: [
            { label: 'Khởi phát', date: '2026-09-20', score: 2, tone: 'warning' },
            { label: 'Đỉnh', date: '2026-09-27', score: 5, tone: 'error' },
            { label: 'Bình thường', date: '2026-10-08', score: 0, tone: 'success' },
          ],
        },
      ],
    },
    {
      id: 'p-087',
      code: 'BN-000087',
      name: 'Nguyễn Thị Lan',
      gender: 'female',
      birthDate: '1985-03-02',
      phone: '0903451112',
      phoneMasked: '0903 ••• 112',
      createdAt: '2025-03-14T02:10:00.000Z',
      insuranceUntil: '2026-09-30',
      diseases: ['CSU'],
      recordCount: 2,
      latestUas7: 12,
      diseaseWeeks: 30,
      history: [
        {
          recordId: 'HS-2026-00255',
          date: '2026-07-01',
          status: 'completed',
          summary: 'CSU ổn định, giảm dần kháng H1. Hẹn 12 tuần.',
          doctor: 'BS. Nguyễn Văn An',
        },
      ],
    },
    {
      id: 'p-199',
      code: 'BN-000199',
      name: 'Nguyễn Thị Lan',
      gender: 'female',
      birthDate: '1998-11-23',
      phone: '0978123540',
      phoneMasked: '0978 ••• 540',
      createdAt: '2026-09-02T03:00:00.000Z',
      diseases: ['Mày đay cấp'],
      recordCount: 1,
      diseaseWeeks: 3,
      history: [
        {
          recordId: 'HS-2026-00390',
          date: '2026-09-02',
          status: 'completed',
          summary: 'Mày đay cấp sau dị ứng thức ăn. Kháng H1 7 ngày.',
          doctor: 'BS. Lê Minh Hà',
        },
      ],
    },
    {
      id: 'p-052',
      code: 'BN-000052',
      name: 'Nguyễn Thị Hằng',
      gender: 'female',
      birthDate: '1979-08-09',
      phone: '0912334006',
      phoneMasked: '0912 ••• 006',
      createdAt: '2024-11-21T01:45:00.000Z',
      insuranceUntil: '2027-03-31',
      diseases: ['CSU', 'Da vẽ nổi'],
      recordCount: 4,
      latestUas7: 7,
      diseaseWeeks: 60,
    },
    {
      id: 'p-160',
      code: 'BN-000160',
      name: 'Lê Văn Minh',
      gender: 'male',
      birthDate: '1988-01-30',
      phone: '0935123772',
      phoneMasked: '0935 ••• 772',
      createdAt: '2026-01-10T04:20:00.000Z',
      diseases: ['Mày đay mạn'],
      recordCount: 2,
      latestUas7: 18,
      diseaseWeeks: 22,
    },
    {
      id: 'p-175',
      code: 'BN-000175',
      name: 'Phạm Thu Hà',
      gender: 'female',
      birthDate: '2001-06-17',
      phone: '0968770331',
      phoneMasked: '0968 ••• 331',
      createdAt: '2026-05-05T07:00:00.000Z',
      diseases: ['Mày đay cấp'],
      recordCount: 1,
      diseaseWeeks: 5,
    },
    {
      id: 'p-140',
      code: 'BN-000140',
      name: 'Võ Quốc Hùng',
      gender: 'male',
      birthDate: '1975-12-04',
      phone: '0987111654',
      phoneMasked: '0987 ••• 654',
      createdAt: '2026-03-18T09:15:00.000Z',
      diseases: ['CSU'],
      recordCount: 2,
      latestUas7: 28,
      diseaseWeeks: 40,
    },
  ];
}

// Codes the mock HIS knows about (BS-22 "Lấy từ HIS"). BN-000214 reuses a phone that already belongs to BN-000123,
// like the design, so the duplicate-phone error is reachable; BN-000220 has a free phone for the happy path.
const HIS_PATIENTS: HisPatient[] = [
  {
    code: 'BN-000214',
    name: 'Đỗ Thị Hoa',
    birthDate: '1990-07-18',
    gender: 'female',
    phone: '0912345456',
    syncedAt: '09:40',
  },
  {
    code: 'BN-000220',
    name: 'Vũ Minh Châu',
    birthDate: '1994-02-09',
    gender: 'male',
    phone: '0944556778',
    syncedAt: '09:41',
  },
];

// Mock state lives in memory: a created patient must show up in the next search.
let mockPatients = createMockPatients();
let mockScenario: PatientsScenario = 'normal';
let nextPatientNumber = 1;

export function setPatientsScenario(scenario: PatientsScenario): void {
  mockScenario = scenario;
}

export function getPatientsScenario(): PatientsScenario {
  return mockScenario;
}

/** Back to the initial patients and the 'normal' scenario. */
export function resetPatientsMock(): void {
  mockPatients = createMockPatients();
  mockScenario = 'normal';
  nextPatientNumber = 1;
}

function failIfErrorScenario(): void {
  if (mockScenario === 'error') {
    throw new PatientApiError('Máy chủ trả lỗi 503.', 503, { traceId: 'a1c4-77d0' });
  }
}

/**
 * Patients whose name (mode 'name', diacritics ignored) or full phone number (mode 'phone', at least 3 digits) matches.
 * An empty query returns no one. Mock data while EXPO_PUBLIC_API_URL is unset, the real endpoint once it is set.
 */
export async function searchPatients(query: string, mode: PatientSearchMode): Promise<PatientsResult> {
  if (!getApiBaseUrl()) {
    failIfErrorScenario();
    let items: MockPatient[] = [];
    if (mode === 'name') {
      const key = normalizeText(query);
      items = key ? mockPatients.filter((patient) => normalizeText(patient.name).includes(key)) : [];
    } else {
      const digits = digitsOnly(query);
      items = digits.length >= 3 ? mockPatients.filter((patient) => patient.phone.includes(digits)) : [];
    }
    return { source: 'mock', items: items.map(toSummary) };
  }

  // The backend searches name, phone number and patient code with one keyword and refuses an empty one.
  const keyword = mode === 'phone' ? digitsOnly(query) : query.trim();
  if (keyword.length === 0 || (mode === 'phone' && keyword.length < 3)) {
    return { source: 'http', items: [] };
  }
  const page = await doctorPatientService.searchPatients({ query: { q: keyword, page: 1, page_size: 50 } });
  return { source: 'http', items: (page.items ?? []).map(summaryFromDto) };
}

/** "BN-000123" from the patient id: the search list has no hospital code, so it stands in until the detail (`his_code`) loads. */
function patientCode(id: string | number): string {
  return `BN-${String(id).padStart(6, '0')}`;
}

function genderFromDto(gender: string | null | undefined): PatientGender | undefined {
  if (gender === 'Nam') {
    return 'male';
  }
  return gender === 'Nu' ? 'female' : undefined;
}

function summaryFromDto(dto: DoctorPatientSummaryResponse): PatientSummary {
  const id = String(dto.patient_id ?? '');
  return {
    id,
    code: patientCode(id),
    name: dto.full_name ?? '',
    gender: genderFromDto(dto.gender),
    birthYear: dto.year_of_birth ?? undefined,
    phoneMasked: dto.phone ? maskPhone(dto.phone) : undefined,
  };
}

type DailyScore = Awaited<ReturnType<typeof uas7Service.getUas7ScoresByPatient>>[number];
type CycleInfo = Awaited<ReturnType<typeof uas7Service.getUas7CyclesByPatient>>[number];

const CYCLE_STATUS: Record<string, string> = {
  DANG_THEO_DOI: 'Đang theo dõi',
  HOAN_THANH: 'Hoàn thành',
  HUY: 'Đã huỷ',
};

const UAS_CYCLE_DAYS = 7;
const UAS_WEEKS_SHOWN = 8;

/**
 * BS-24 from the daily scores: one week per cycle, the weekly UAS7 being the sum of its daily scores (0-42), the same for
 * ISS7 (itch) and HSS7 (wheals). A week with fewer than seven scored days says so in the note.
 */
function buildUas(scores: DailyScore[], cycleInfo: CycleInfo[]): { weeks: UasWeek[]; rows: UasRow[]; latest?: number } {
  const infoById = new Map(cycleInfo.map((cycle) => [String(cycle.cycle_id), cycle]));
  const cycles = new Map<string, DailyScore[]>();
  for (const score of scores) {
    const key = String(score.cycle_id ?? 'none');
    cycles.set(key, [...(cycles.get(key) ?? []), score]);
  }

  const all = [...cycles.entries()]
    .map(([key, days]) => {
      const info = infoById.get(key);
      const sorted = [...days].sort((a, b) => String(a.score_date ?? '').localeCompare(String(b.score_date ?? '')));
      const sum = (pick: (day: DailyScore) => number | undefined) =>
        sorted.reduce((total, day) => total + (pick(day) ?? 0), 0);
      return {
        weekStart: info?.start_date ?? undefined,
        // The cycle's own last day when there is one: a running cycle ends later than its last scored day.
        weekEnd: String(info?.end_date ?? sorted[sorted.length - 1].score_date ?? ''),
        status: info?.cycle_status ? (CYCLE_STATUS[info.cycle_status] ?? info.cycle_status) : undefined,
        iss: sum((day) => day.iss_score),
        hss: sum((day) => day.hss_score),
        uas: sum((day) => day.total_score ?? (day.iss_score ?? 0) + (day.hss_score ?? 0)),
        days: info?.eligible_day_count ?? sorted.length,
        dayList: sorted
          .filter((day) => day.uas7_id != null)
          .map((day): UasDay => ({
            ...toStoredDailyScore(day),
            date: String(day.score_date ?? ''),
            iss: day.iss_score ?? 0,
            hss: day.hss_score ?? 0,
          })),
      };
    })
    .filter((week) => week.weekEnd)
    .sort((a, b) => a.weekEnd.localeCompare(b.weekEnd));

  const shown = all.slice(-UAS_WEEKS_SHOWN);
  // A UAS7 is only meaningful over seven scored days, so the latest figure is that of the latest full week.
  const latestFull = [...all].reverse().find((week) => week.days >= UAS_CYCLE_DAYS) ?? all[all.length - 1];
  const first = all.length - shown.length;
  return {
    latest: latestFull?.uas,
    weeks: shown.map((week, index) => ({ week: `T${first + index + 1}`, score: week.uas })),
    rows: [...shown].reverse().map((week) => ({
      days: week.dayList,
      weekStart: week.weekStart,
      status: week.status,
      weekEnd: week.weekEnd,
      iss: week.iss,
      hss: week.hss,
      uas: week.uas,
      note: week.days < UAS_CYCLE_DAYS ? `Thiếu ${UAS_CYCLE_DAYS - week.days} ngày ghi nhận` : '—',
    })),
  };
}

function lesionTone(score: number | undefined): LesionMilestone['tone'] {
  if (score === undefined) {
    return 'warning';
  }
  if (score <= 3) {
    return 'success';
  }
  return score <= 6 ? 'warning' : 'error';
}

/**
 * BS-25 from the backend: the latest lesion episode over the patient's records, its body sites and the photos taken at each
 * (the stage of a photo is its milestone). The photo file itself is not shown (the screen draws a placeholder).
 */
async function loadLesions(recordIds: string[]): Promise<Pick<Patient, 'lesionEpisode' | 'lesionSites'>> {
  const lists = await Promise.all(
    recordIds.map((recordId) =>
      lesionsService.getMyLesionEpisodes({ query: { chronic_record_id: recordId } }).catch(() => []),
    ),
  );
  const latest = lists
    .flatMap((list) => list ?? [])
    .filter((episode) => episode.episode_id !== undefined)
    .sort((a, b) => String(b.onset_at ?? b.created_at ?? '').localeCompare(String(a.onset_at ?? a.created_at ?? '')))[0];
  if (!latest) {
    return {};
  }

  const episodeId = String(latest.episode_id);
  const [locations, photos] = await Promise.all([
    lesionsService.getLesionLocations({ query: { episode_id: episodeId } }).catch(() => []),
    lesionsService.getLesionPhotos({ query: { episode_id: episodeId } }).catch(() => []),
  ]);
  const places = locations ?? [];
  const shots = photos ?? [];

  const toMilestone = (photo: (typeof shots)[number]): LesionMilestone => {
    const nrs = [photo.diem_ngua_nrs, photo.diem_dau_nrs, photo.diem_bong_rat_nrs].filter(
      (value): value is number => typeof value === 'number',
    );
    const score = nrs.length > 0 ? Math.max(...nrs) : undefined;
    return {
      label: photo.progression_stage || 'Mốc theo dõi',
      date: photo.captured_at ?? photo.created_at ?? '',
      score,
      tone: lesionTone(score),
      imageUrl: photo.attachment?.file_url || undefined,
    };
  };
  const byDate = (a: LesionMilestone, b: LesionMilestone) => a.date.localeCompare(b.date);

  const sites: LesionSite[] = places.map((place) => ({
    name: place.body_location || 'Chưa rõ vị trí',
    milestones: shots
      .filter((photo) => photo.location_id === place.location_id)
      .map(toMilestone)
      .sort(byDate),
  }));
  const known = new Set(places.map((place) => place.location_id));
  const loose = shots.filter((photo) => !known.has(photo.location_id)).map(toMilestone);
  if (loose.length > 0) {
    sites.push({ name: 'Chưa rõ vị trí', milestones: loose.sort(byDate) });
  }

  const scores = sites.flatMap((site) => site.milestones.map((milestone) => milestone.score)).filter(
    (value): value is number => value !== undefined,
  );
  return {
    lesionEpisode: {
      startedAt: String(latest.onset_at ?? latest.created_at ?? ''),
      photoCount: shots.length,
      peakScore: scores.length > 0 ? Math.max(...scores) : undefined,
    },
    lesionSites: sites,
  };
}

/** Profile part of BS-23 from `GET /doctor/patients/{id}`: the hospital code (`his_code`) and the date of birth when the backend has them. */
function profileFromDto(id: string, dto: DoctorPatientDetailResponse): Patient {
  return {
    id,
    code: dto.his_code || patientCode(id),
    name: dto.full_name ?? '',
    gender: genderFromDto(dto.gender),
    birthDate: dto.date_of_birth ?? undefined,
    birthYear: dto.year_of_birth ?? undefined,
    phone: dto.phone ?? undefined,
    phoneMasked: dto.phone ? maskPhone(dto.phone) : undefined,
    insuranceUntil: dto.health_insurance_valid_until ?? undefined,
    insuranceNumber: dto.health_insurance_number || undefined,
    address: [dto.street_address, dto.ward_commune, dto.province_city].filter(Boolean).join(', ') || undefined,
    occupation: occupationLabel(dto.occupation) || undefined,
    ethnicity: dto.ethnicity || undefined,
    emergencyContactName: dto.emergency_contact_name_and_address || undefined,
    emergencyContactPhone: dto.emergency_contact_phone_number || undefined,
    avatarUrl: dto.avatar_url || undefined,
    currentRecord: currentRecordFromDto(dto.current_record),
  };
}

function currentRecordFromDto(dto: DoctorPatientDetailResponse['current_record']): PatientCurrentRecord | undefined {
  if (!dto) {
    return undefined;
  }
  return {
    type: toRecordType(dto.record_type) ?? undefined,
    visitNumber: dto.latest_exam?.visit_number ?? undefined,
    visitDate: dto.latest_exam?.exam_date ?? undefined,
    latestUas7: dto.latest_uas7?.latest_score ?? undefined,
    latestUct: dto.latest_uct?.uct_score ?? undefined,
    latestDlqi: dto.latest_uct?.dlqi_score ?? undefined,
  };
}

/**
 * The profile of a patient for the card on D3: `GET /doctor/patients/{id}` alone, without the records, UAS7 scores and
 * photos that `getPatient` also loads. Null when the mock has no such patient.
 */
export async function getPatientProfile(id: string): Promise<Patient | null> {
  if (!getApiBaseUrl()) {
    const patient = mockPatients.find((candidate) => candidate.id === id);
    return patient ? { ...patient } : null;
  }
  return profileFromDto(id, await doctorPatientService.getPatientDetail({ params: { patient_id: Number(id) } }));
}

/**
 * The record to show when the doctor taps a patient: the open one, else the newest. Null when the patient has no record, and
 * in mock mode, where the records have no mock.
 */
export async function findRecordToOpen(patientId: string): Promise<string | null> {
  if (!getApiBaseUrl()) {
    return null;
  }
  const data = await medicalRecordsService.listMedicalRecords({ query: { patient_id: patientId, page: 1, size: 100 } });
  const records = [...(data.content ?? [])].sort((a, b) => (b.record_id ?? 0) - (a.record_id ?? 0));
  const record = records.find((item) => item.status !== 'completed' && item.status !== 'cancelled') ?? records[0];
  return record?.record_id === undefined ? null : String(record.record_id);
}

/**
 * BS-23 from the backend: the profile (`/doctor/patients/{id}`) plus what the patient's records, exam history and UAS7 scores
 * say. Throws an `ApiError` (404) when the patient does not exist.
 */
async function getPatientFromBackend(id: string): Promise<Patient> {
  const patientId = id;
  const [detail, records, exams, scores, cycleInfo] = await Promise.all([
    doctorPatientService.getPatientDetail({ params: { patient_id: Number(patientId) } }),
    medicalRecordsService.listMedicalRecords({ query: { patient_id: patientId, page: 1, size: 100 } }),
    medicalRecordsService.getPatientRecordHistory({ params: { patient_id: patientId } }),
    uas7Service.getUas7ScoresByPatient({ params: { patient_id: patientId } }).catch(() => []),
    uas7Service.getUas7CyclesByPatient({ params: { patient_id: patientId } }).catch(() => []),
  ]);

  const list = records.content ?? [];
  const profile = profileFromDto(id, detail);
  if (list.length === 0) {
    // A patient without any record yet: the profile alone.
    return { ...profile, recordCount: 0, history: [] };
  }

  const history: PatientHistoryItem[] = list.map((record) => {
    const recordId = String(record.record_id ?? '');
    const visits = (exams ?? [])
      .filter((exam) => String(exam.record_id) === recordId)
      .sort((a, b) => String(b.exam_date ?? '').localeCompare(String(a.exam_date ?? '')));
    const type = toRecordType(record.record_type);
    const status = toRecordStatus(record.status);
    return {
      recordId,
      code: recordCode(recordId),
      date: visits[0]?.exam_date ?? record.first_examination_at ?? '',
      status: status === 'completed' || status === 'cancelled' ? 'completed' : 'in_progress',
      summary: [
        type ? RECORD_TYPE_LABEL[type] : '',
        record.referral_diagnosis || record.initial_clinic_diagnosis || '',
        visits.length > 0 ? `Tái khám lần ${visits.length}` : '',
      ]
        .filter(Boolean)
        .join(' · '),
      doctor: visits[0]?.doctor?.doctor_name ? `BS. ${visits[0].doctor.doctor_name}` : '',
    };
  });
  history.sort((a, b) => b.date.localeCompare(a.date));

  const open = list.find((record) => !isRecordClosed(toRecordStatus(record.status))) ?? list[0];
  const types = [...new Set(list.map((record) => toRecordType(record.record_type)))].filter(
    (type): type is RecordType => type !== null,
  );
  const uas = buildUas(scores ?? [], cycleInfo ?? []);
  const lesions = await loadLesions(list.map((record) => String(record.record_id ?? '')));

  return {
    ...profile,
    diseases: types.map((type) => RECORD_TYPE_LABEL[type]),
    recordCount: records.totalElements ?? list.length,
    latestUas7: uas.latest,
    diseaseWeeks: open.onset_duration_weeks ?? undefined,
    history,
    uasWeeks: uas.weeks,
    uasRows: uas.rows,
    ...lesions,
  };
}

/** One patient for BS-23..BS-25. Throws an `ApiError` with status 404 when the patient does not exist. */
export async function getPatient(id: string): Promise<Patient> {
  if (!getApiBaseUrl()) {
    failIfErrorScenario();
    const patient = mockPatients.find((candidate) => candidate.id === id);
    if (!patient) {
      throw new ApiError('Không tìm thấy bệnh nhân.', 404);
    }
    return { ...patient };
  }

  return getPatientFromBackend(id);
}

/**
 * Creates a patient (BS-22). Throws a `PatientApiError` with status 409 and `existing` when the phone number (or the
 * patient ID) already belongs to someone else.
 */
export async function createPatient(input: NewPatientInput): Promise<Patient> {
  if (!getApiBaseUrl()) {
    const phone = digitsOnly(input.phone);
    const samePhone = mockPatients.find((patient) => patient.phone === phone);
    if (samePhone) {
      throw new PatientApiError('Số điện thoại đã thuộc về bệnh nhân khác.', 409, {
        existing: { id: samePhone.id, code: samePhone.code, name: samePhone.name },
      });
    }
    const sameCode = mockPatients.find((patient) => patient.code === input.code);
    if (sameCode) {
      throw new PatientApiError('Mã bệnh nhân đã tồn tại.', 409, {
        existing: { id: sameCode.id, code: sameCode.code, name: sameCode.name },
      });
    }

    const created: MockPatient = {
      id: `p-new-${nextPatientNumber}`,
      code: input.code,
      name: input.name.trim(),
      gender: input.gender,
      birthDate: input.birthDate,
      phone,
      phoneMasked: maskPhone(phone),
      createdAt: new Date().toISOString(),
      recordCount: 0,
      history: [],
    };
    nextPatientNumber += 1;
    mockPatients = [created, ...mockPatients];
    return { ...created };
  }

  // BE-3: no endpoint lets a doctor create a patient (`POST /admin/patients` is admin only).
  throw new ApiError('Máy chủ chưa cho bác sĩ tạo bệnh nhân mới. Hãy nhờ quản trị viên tạo tài khoản bệnh nhân.', 501);
}

/** BS-22 "Lấy từ HIS". Throws an `ApiError` with status 404 for a code the HIS does not know. */
export async function lookupHis(code: string): Promise<HisPatient> {
  if (!getApiBaseUrl()) {
    const found = HIS_PATIENTS.find((candidate) => candidate.code === code.trim().toUpperCase());
    if (!found) {
      throw new ApiError('Không tìm thấy mã trong HIS.', 404);
    }
    return { ...found };
  }

  // BE-3: the backend has no HIS integration yet.
  throw new ApiError('Chưa kết nối được hệ thống HIS.', 501);
}
