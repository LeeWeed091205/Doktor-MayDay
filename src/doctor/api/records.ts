import { ApiError, getApiBaseUrl, request } from '@/shared/api/client';
import { getPatient } from '@/doctor/api/patients';
import { getWorklist } from '@/doctor/api/worklist';

// ASSUMPTION: the backend has not published a contract yet. These shapes, the `/records` and `/record-templates` paths
// and the rules below follow the BS-30..BS-43 design and its sample data. Replace when BE delivers OpenAPI.
export type RecordStatus = 'in_progress' | 'completed';

export type RecordTemplate = {
  id: string;
  name: string;
  version: string;
  description: string;
  meta: string;
  /** False for a template that is kept for old records only ("Mày đay cấp"). */
  available: boolean;
};

export type RecordPatient = {
  /** Id in `src/api/patients.ts`, when the record was created from a patient profile. */
  patientId?: string;
  code: string;
  name: string;
  /** Display text, "Nữ" or "Nam". */
  gender: string;
  /** ISO 8601 date (yyyy-mm-dd). */
  birthDate: string;
};

export type CinduTest = {
  id: string;
  name: string;
  result?: 'positive' | 'negative';
  fricScore?: number;
  itch?: number;
  pain?: number;
  burning?: number;
};

export type PreviousTreatment = {
  id: string;
  name: string;
  perDay: string;
  weeks: string;
  adherence: string;
  response: string;
};

export type StopRow = { id: string; name: string; from: string; days: string; reason: string };

/** What each step of the record holds. Every field is optional: a draft starts empty. */
export type RecordSections = {
  administrative: { occupation?: string };
  course: {
    onsetWeeks?: string;
    /** What the patient said in the app, shown under the onset field ("Bệnh nhân khai 10 tuần · BS sửa 09:40"). */
    reportedOnsetWeeks?: string;
    /** ISO 8601 date-time of the doctor's last edit of the onset field. */
    onsetEditedAt?: string;
    /** "wheals" | "angioedema" | "both" */
    manifestation?: string;
    /** "random" | "stimulus" | "both" */
    triggers?: string;
    /** "random" | "stimulus" | "equal" | "unknown" */
    dominant?: string;
    currentWheals?: 'yes' | 'no';
    /** Wheal fields the design counts but does not draw (2.2 "n/8 trường"). */
    wheal?: Record<string, string>;
  };
  cindu: {
    stoppedAntihistamine?: 'yes' | 'no';
    stoppedFor?: string;
    tests?: CinduTest[];
  };
  history: {
    previousTreatments?: PreviousTreatment[];
    pulse?: string;
    bpSystolic?: string;
    bpDiastolic?: string;
  };
  diagnosis: {
    main?: 'csu' | 'cindu' | 'both';
    csuGroup?: string;
    cinduGroups?: string[];
    cinduOther?: string[];
  };
  treatment: {
    groups?: string[];
    drugName?: string;
    drugDose?: string;
    drugWeeks?: string;
  };
  followUp: {
    /** ISO 8601 date. */
    date?: string;
    stopRx?: 'yes' | 'no';
    stopRows?: StopRow[];
    summary?: string;
  };
  review: { confirmed?: boolean };
};

export type SectionKey = keyof RecordSections;

export type AuditEntry = { title: string; by: string; /** ISO 8601 date-time. */ at: string };

export type MedicalRecord = Partial<RecordSections> & {
  recordId: string;
  patient: RecordPatient;
  templateId: string;
  templateName: string;
  status: RecordStatus;
  /** ISO 8601 date-time. */
  createdAt: string;
  savedAt?: string;
  completedAt?: string;
  completedBy?: string;
  audit: AuditEntry[];
  /** Data that comes from other systems and has no screen yet (HIS lab values, photos the patient sent). */
  hisReady?: boolean;
  photosFromPatient?: number;
  /** Mock only: pre-written progress labels for a seeded record, as drawn in the design (the real count is not stored). */
  partOverrides?: Partial<Record<PartKey, { status: PartStatus; label: string }>>;
  /** What the doctor wrote when finishing, shown on BS-43. */
  nextStep?: string;
  /** Read-only rows of card A1 ("Từ HIS"); a draft without them shows what the record knows about the patient. */
  hisFields?: { label: string; value: string }[];
  /** "09:20" of "Đồng bộ HIS lúc 09:20". */
  hisSyncedAt?: string;
  /** One line about the lab orders for the review row ("4 chỉ định · 2 có kết quả · 2 đang chờ"); the orders have no screen yet. */
  labSummary?: string;
};

export type PartKey = 'A' | 'B1' | 'B2' | 'B2.4' | 'B3-5' | 'B6' | 'B7' | 'D' | 'C';
export type PartStatus = 'done' | 'partial' | 'empty' | 'his' | 'photos';

export type RecordPart = { key: PartKey; title: string; status: PartStatus; label: string };

export type RecordProgress = {
  done: number;
  /** The design headline says "n/10 XONG" while it lists 9 parts; the 10 is kept as drawn. */
  total: number;
  parts: RecordPart[];
};

/** `ApiError` only carries message and status; the save chip (BS-35) wants the trace ID of a failed save. */
export class RecordApiError extends ApiError {
  readonly traceId?: string;

  constructor(message: string, status: number, details: { traceId?: string } = {}) {
    super(message, status);
    this.name = 'RecordApiError';
    this.traceId = details.traceId;
  }
}

/** Mock scenarios, picked from the dev screen `/dev/records`. They only affect the mock branch. */
export type RecordsScenario = 'normal' | 'saveError';

const CURRENT_DOCTOR = 'BS. Nguyễn Văn An';
const PARTS_TOTAL = 10;
// Fields the design counts for B2 ("Đang điền · 8/14"); the app only draws five of them.
const COURSE_SLOTS = 14;

/** ISO date-time for "<daysAgo> days ago at HH:mm" on this device, so the mock always reads "today". */
function at(daysAgo: number, time: string): string {
  const [hours, minutes] = time.split(':').map(Number);
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  date.setHours(hours, minutes, 0, 0);
  return date.toISOString();
}

const TEMPLATES: RecordTemplate[] = [
  {
    id: 'first-visit',
    name: 'Mày đay mạn tính · Lần khám đầu',
    version: 'v2.1',
    description: 'Đủ 4 phần A · B · D · C theo BA mạn chốt. 9 bước chuyên môn, có test CIndU.',
    meta: 'Khoảng 25 phút · Dùng nhiều nhất',
    available: true,
  },
  {
    id: 'follow-up',
    name: 'Mày đay mạn tính · Tái khám',
    version: 'v1.3',
    description: 'Rút gọn: diễn biến, UAS7/UCT, điều chỉnh điều trị, hẹn lần sau.',
    meta: 'Khoảng 10 phút',
    available: true,
  },
  {
    id: 'acute',
    name: 'Mày đay cấp',
    version: 'v1.0',
    description: 'Đã ngừng dùng cho hồ sơ mới.',
    meta: 'Chỉ xem hồ sơ cũ',
    available: false,
  },
];

const BINH: RecordPatient = { patientId: 'p-123', code: 'BN-000123', name: 'Trần Thị Bình', gender: 'Nữ', birthDate: '1992-05-12' };

// Fictional data only: never put real patient information here.
function createMockRecords(): MedicalRecord[] {
  return [
    {
      recordId: 'HS-2026-00412',
      patient: BINH,
      templateId: 'first-visit',
      templateName: 'Lần khám đầu v2.1',
      status: 'in_progress',
      createdAt: at(0, '08:45'),
      savedAt: at(0, '09:41'),
      audit: [
        { title: 'Nhận hồ sơ', by: CURRENT_DOCTOR, at: at(0, '09:02') },
        { title: 'Tạo hồ sơ', by: 'Bệnh nhân (app)', at: at(0, '08:45') },
      ],
      administrative: { occupation: 'Nhân viên văn phòng' },
      hisSyncedAt: '09:20',
      labSummary: '4 chỉ định · 2 có kết quả · 2 đang chờ',
      hisFields: [
        { label: 'Họ và tên', value: 'Trần Thị Bình' },
        { label: 'Ngày sinh', value: '12/05/1992' },
        { label: 'Giới tính', value: 'Nữ' },
        { label: 'Số điện thoại', value: '0912 345 456' },
        { label: 'Dân tộc', value: 'Kinh' },
        { label: 'Địa chỉ', value: 'Số 8 ngõ 42, P. Kim Liên, Hà Nội' },
        { label: 'Số thẻ BHYT', value: 'DN 4 01 0123456789' },
        { label: 'BHYT giá trị đến', value: '31/12/2026' },
        { label: 'Khám lần đầu', value: '09/10/2026 08:30' },
      ],
      course: {
        onsetWeeks: '12',
        reportedOnsetWeeks: '10',
        onsetEditedAt: at(0, '09:40'),
        manifestation: 'both',
        triggers: 'both',
        dominant: 'equal',
        currentWheals: 'yes',
        wheal: { frequency: 'daily' },
      },
      history: {
        previousTreatments: [
          { id: 'rx1', name: 'Fexofenadine 180 mg', perDay: '1 viên/ngày', weeks: '8 tuần', adherence: 'Tuân thủ đều', response: 'Đáp ứng một phần' },
          { id: 'rx2', name: 'Desloratadine 5 mg', perDay: '2 viên/ngày', weeks: '4 tuần', adherence: 'Không đều', response: 'Không đáp ứng' },
        ],
        pulse: '82',
        bpSystolic: '120',
        bpDiastolic: '80',
      },
      hisReady: true,
      photosFromPatient: 3,
      partOverrides: {
        B2: { status: 'partial', label: 'Đang điền · 8/14' },
        'B3-5': { status: 'his', label: 'Có dữ liệu HIS' },
        D: { status: 'photos', label: '3 ảnh từ bệnh nhân' },
      },
    },
    {
      recordId: 'HS-2026-00301',
      patient: BINH,
      templateId: 'first-visit',
      templateName: 'Lần khám đầu v2.1',
      status: 'completed',
      createdAt: '2026-08-12T08:45:00+07:00',
      savedAt: '2026-08-12T10:24:00+07:00',
      completedAt: '2026-08-12T10:24:00+07:00',
      completedBy: CURRENT_DOCTOR,
      audit: [
        { title: 'Hoàn tất bệnh án', by: CURRENT_DOCTOR, at: '2026-08-12T10:24:00+07:00' },
        { title: 'Sửa B7 · liều Bilastine', by: CURRENT_DOCTOR, at: '2026-08-12T10:18:00+07:00' },
        { title: 'Nhận hồ sơ', by: CURRENT_DOCTOR, at: '2026-08-12T09:02:00+07:00' },
        { title: 'Tạo hồ sơ', by: 'Bệnh nhân (app)', at: '2026-08-12T08:45:00+07:00' },
      ],
      administrative: { occupation: 'Nhân viên văn phòng' },
      course: { onsetWeeks: '8', manifestation: 'wheals', triggers: 'random', dominant: 'random', currentWheals: 'yes' },
      cindu: { stoppedAntihistamine: 'no', tests: [{ id: 't1', name: 'Da vẽ nổi (FricTest)', result: 'positive', fricScore: 3, itch: 7, pain: 2 }] },
      history: {
        previousTreatments: [
          { id: 'rx1', name: 'Fexofenadine 180 mg', perDay: '1 viên/ngày', weeks: '8 tuần', adherence: 'Tuân thủ đều', response: 'Đáp ứng một phần' },
        ],
        pulse: '82',
        bpSystolic: '120',
        bpDiastolic: '80',
      },
      diagnosis: { main: 'both', csuGroup: 'Type IIb', cinduGroups: ['Chứng da vẽ nổi'], cinduOther: [] },
      treatment: { groups: ['Kháng histamine H1 thế hệ 2'], drugName: 'Bilastine 20 mg', drugDose: '4 viên/ngày', drugWeeks: '8' },
      followUp: {
        date: '2026-10-07',
        stopRx: 'yes',
        stopRows: [{ id: 's1', name: 'Fexofenadine 180 mg', from: '30/09/2026', days: '7 ngày', reason: 'Test huyết thanh tự thân' }],
        summary: 'CSU kiểm soát kém (UCT 6). Tăng kháng H1 lên 4 lần liều. Hẹn 8 tuần.',
      },
      review: { confirmed: true },
      hisReady: true,
      photosFromPatient: 3,
      labSummary: '4 chỉ định · 2 có kết quả · 2 đang chờ',
      nextStep: 'Đánh giá lại UCT, đọc kết quả ASST và BAT. Cân nhắc omalizumab nếu không đáp ứng kháng H1 liều cao.',
    },
    {
      recordId: 'HS-2026-00188',
      patient: BINH,
      templateId: 'first-visit',
      templateName: 'Lần khám đầu v2.1',
      status: 'completed',
      createdAt: '2026-06-03T08:30:00+07:00',
      savedAt: '2026-06-03T09:40:00+07:00',
      completedAt: '2026-06-03T09:40:00+07:00',
      completedBy: 'BS. Lê Minh Hà',
      audit: [
        { title: 'Hoàn tất bệnh án', by: 'BS. Lê Minh Hà', at: '2026-06-03T09:40:00+07:00' },
        { title: 'Nhận hồ sơ', by: 'BS. Lê Minh Hà', at: '2026-06-03T08:50:00+07:00' },
        { title: 'Tạo hồ sơ', by: 'Bệnh nhân (app)', at: '2026-06-03T08:30:00+07:00' },
      ],
      administrative: { occupation: 'Nhân viên văn phòng' },
      course: { onsetWeeks: '4', manifestation: 'wheals', triggers: 'stimulus', dominant: 'stimulus', currentWheals: 'yes' },
      diagnosis: { main: 'both', csuGroup: 'Không xác định', cinduGroups: ['Chứng da vẽ nổi'], cinduOther: [] },
      treatment: { groups: ['Kháng histamine H1 thế hệ 2'], drugName: 'Fexofenadine 180 mg', drugDose: '1 viên/ngày', drugWeeks: '8' },
      followUp: { date: '2026-08-12', stopRx: 'no', stopRows: [], summary: 'Khám lần đầu. CSU + da vẽ nổi (+). Kháng H1 liều chuẩn.' },
      review: { confirmed: true },
      nextStep: 'Hẹn tái khám sau 8 tuần, ghi UAS7 mỗi tuần.',
    },
  ];
}

// Mock state lives in memory: a draft saved on one screen must be there on the next (the draft is lost on reload).
let mockRecords = createMockRecords();
let mockScenario: RecordsScenario = 'normal';
// New IDs start above the record IDs of the worklist mock (HS-2026-00405..00414), so a created record never shares an ID
// with a worklist record of another patient.
const FIRST_NEW_NUMBER = 500;
let lastNumber = FIRST_NEW_NUMBER;

export function setRecordsScenario(scenario: RecordsScenario): void {
  mockScenario = scenario;
}

export function getRecordsScenario(): RecordsScenario {
  return mockScenario;
}

/** Back to the initial records and the 'normal' scenario. */
export function resetRecordsMock(): void {
  mockRecords = createMockRecords();
  mockScenario = 'normal';
  lastNumber = FIRST_NEW_NUMBER;
}

function newRecordId(): string {
  const used = mockRecords.map((record) => Number(record.recordId.slice(-5))).filter((value) => !Number.isNaN(value));
  lastNumber = Math.max(lastNumber, ...used) + 1;
  return `HS-2026-${String(lastNumber).padStart(5, '0')}`;
}

function genderText(gender: string): string {
  return gender === 'female' ? 'Nữ' : gender === 'male' ? 'Nam' : gender;
}

function copyRecord(record: MedicalRecord): MedicalRecord {
  return JSON.parse(JSON.stringify(record)) as MedicalRecord;
}

function filled(value: unknown): boolean {
  return Array.isArray(value) ? value.length > 0 : value !== undefined && value !== null && value !== '';
}

/** The parts list of BS-31 and how many of them are done. A pure function: it does not read or write the mock. */
export function summarizeParts(record: MedicalRecord): RecordProgress {
  const override = record.partOverrides ?? {};
  const course = record.course ?? {};
  const courseFilled = [course.onsetWeeks, course.manifestation, course.triggers, course.dominant, course.currentWheals].filter(filled).length;
  const wheal = Object.values(course.wheal ?? {}).filter(filled).length;
  const cindu = record.cindu ?? {};
  const history = record.history ?? {};
  const treatment = record.treatment ?? {};
  const chosenGroups = (treatment.groups ?? []).length > 0;

  const computed: Record<PartKey, { title: string; status: PartStatus; label: string }> = {
    A: filled(record.administrative?.occupation)
      ? { title: 'Hành chính', status: 'done', label: 'Xong' }
      : { title: 'Hành chính', status: 'empty', label: 'Chưa điền' },
    B1: { title: 'Phần lưu trữ', status: 'done', label: 'Xong' },
    B2:
      courseFilled === 0
        ? { title: 'Bệnh cảnh hiện tại', status: 'empty', label: 'Chưa điền' }
        : courseFilled >= 5
          ? { title: 'Bệnh cảnh hiện tại', status: 'done', label: 'Xong' }
          : { title: 'Bệnh cảnh hiện tại', status: 'partial', label: `Đang điền · ${courseFilled + wheal}/${COURSE_SLOTS}` },
    'B2.4':
      filled(cindu.tests) && filled(cindu.stoppedAntihistamine)
        ? { title: 'Test CIndU & điểm đánh giá', status: 'done', label: 'Xong' }
        : filled(cindu.tests) || filled(cindu.stoppedAntihistamine)
          ? { title: 'Test CIndU & điểm đánh giá', status: 'partial', label: 'Đang điền' }
          : { title: 'Test CIndU & điểm đánh giá', status: 'empty', label: 'Chưa điền' },
    'B3-5':
      filled(history.previousTreatments) && filled(history.pulse) && filled(history.bpSystolic)
        ? { title: 'Bệnh sử, khám, cận lâm sàng', status: 'done', label: 'Xong' }
        : filled(history.previousTreatments) || filled(history.pulse) || filled(history.bpSystolic)
          ? { title: 'Bệnh sử, khám, cận lâm sàng', status: 'partial', label: 'Đang điền' }
          : record.hisReady
            ? { title: 'Bệnh sử, khám, cận lâm sàng', status: 'his', label: 'Có dữ liệu HIS' }
            : { title: 'Bệnh sử, khám, cận lâm sàng', status: 'empty', label: 'Chưa điền' },
    B6: filled(record.diagnosis?.main)
      ? { title: 'Chẩn đoán xác định', status: 'done', label: 'Xong' }
      : { title: 'Chẩn đoán xác định', status: 'empty', label: 'Chưa điền' },
    B7: filled(treatment.drugName)
      ? { title: 'Điều trị & đơn thuốc', status: 'done', label: 'Xong' }
      : chosenGroups
        ? { title: 'Điều trị & đơn thuốc', status: 'partial', label: 'Đang điền' }
        : { title: 'Điều trị & đơn thuốc', status: 'empty', label: 'Chưa điền' },
    D: (record.photosFromPatient ?? 0) > 0
      ? { title: 'Ảnh', status: 'photos', label: `${record.photosFromPatient} ảnh từ bệnh nhân` }
      : { title: 'Ảnh', status: 'empty', label: 'Chưa có ảnh' },
    C: filled(record.followUp?.date)
      ? { title: 'Tái khám & tóm tắt', status: 'done', label: 'Xong' }
      : { title: 'Tái khám & tóm tắt', status: 'empty', label: 'Chưa điền' },
  };

  const keys: PartKey[] = ['A', 'B1', 'B2', 'B2.4', 'B3-5', 'B6', 'B7', 'D', 'C'];
  const parts: RecordPart[] = keys.map((key) => ({ key, ...computed[key], ...override[key] }));
  return { done: parts.filter((part) => part.status === 'done').length, total: PARTS_TOTAL, parts };
}

export async function listTemplates(): Promise<RecordTemplate[]> {
  if (!getApiBaseUrl()) {
    return TEMPLATES.map((template) => ({ ...template }));
  }
  return request<RecordTemplate[]>('/record-templates');
}

/**
 * Starts a draft for a patient. Throws an `ApiError` with status 422 for a template that is view-only, and passes on
 * the error of `getPatient` (for example 404).
 */
export async function createRecord(patientId: string, templateId: string): Promise<MedicalRecord> {
  if (!getApiBaseUrl()) {
    const template = TEMPLATES.find((candidate) => candidate.id === templateId);
    if (!template || !template.available) {
      throw new ApiError('Mẫu này không dùng để tạo bệnh án mới.', 422);
    }
    const patient = await getPatient(patientId);
    const now = new Date().toISOString();
    const created: MedicalRecord = {
      recordId: newRecordId(),
      patient: { patientId: patient.id, code: patient.code, name: patient.name, gender: genderText(patient.gender), birthDate: patient.birthDate.slice(0, 10) },
      templateId: template.id,
      templateName: `${template.name.split(' · ').pop()} ${template.version}`,
      status: 'in_progress',
      createdAt: now,
      savedAt: now,
      audit: [{ title: 'Tạo hồ sơ', by: CURRENT_DOCTOR, at: now }],
    };
    mockRecords = [created, ...mockRecords];
    return copyRecord(created);
  }
  return request<MedicalRecord>('/records', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ patientId, templateId }),
  });
}

/**
 * One record. A record that is not in the mock yet is started as an empty draft when the worklist knows it (an accepted
 * record has no content until the doctor fills it); otherwise this throws an `ApiError` with status 404.
 */
export async function getRecord(recordId: string): Promise<MedicalRecord> {
  if (!getApiBaseUrl()) {
    const existing = mockRecords.find((record) => record.recordId === recordId);
    if (existing) {
      return copyRecord(existing);
    }
    const { items } = await getWorklist();
    const item = items.find((candidate) => candidate.recordId === recordId);
    if (!item) {
      throw new ApiError('Không tìm thấy bệnh án.', 404);
    }
    const draft: MedicalRecord = {
      recordId,
      patient: {
        code: item.patientCode ?? '',
        name: item.patientName,
        gender: item.gender ?? '',
        birthDate: item.birthDate?.slice(0, 10) ?? '',
      },
      templateId: 'first-visit',
      templateName: 'Lần khám đầu v2.1',
      status: item.status === 'completed' ? 'completed' : 'in_progress',
      createdAt: item.createdAt,
      savedAt: item.updatedAt ?? item.createdAt,
      audit: [{ title: 'Tạo hồ sơ', by: item.createdBy ?? 'Bệnh nhân (app)', at: item.createdAt }],
    };
    mockRecords = [...mockRecords, draft];
    return copyRecord(draft);
  }
  return request<MedicalRecord>(`/records/${encodeURIComponent(recordId)}`);
}

/**
 * Merges a patch into the record, section by section, and stamps the save time. Throws an `ApiError` with status 409
 * for a record that is already completed, and a `RecordApiError` with status 503 in the 'saveError' scenario.
 */
export async function saveRecord(recordId: string, patch: Partial<RecordSections>): Promise<MedicalRecord> {
  if (!getApiBaseUrl()) {
    if (mockScenario === 'saveError') {
      throw new RecordApiError('Máy chủ trả lỗi 503.', 503, { traceId: 'c3d9-52e1' });
    }
    const record = mockRecords.find((candidate) => candidate.recordId === recordId);
    if (!record) {
      throw new ApiError('Không tìm thấy bệnh án.', 404);
    }
    if (record.status === 'completed') {
      throw new ApiError('Bệnh án đã hoàn tất, không sửa được.', 409);
    }
    const target = record as Record<string, unknown>;
    for (const key of Object.keys(patch) as SectionKey[]) {
      target[key] = { ...((target[key] as object | undefined) ?? {}), ...patch[key] };
    }
    record.savedAt = new Date().toISOString();
    return copyRecord(record);
  }
  return request<MedicalRecord>(`/records/${encodeURIComponent(recordId)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  });
}

/**
 * Finishes the record: it becomes read only. Throws an `ApiError` with status 422 when the doctor has not ticked the
 * confirmation, and 409 when the record is already completed.
 */
export async function completeRecord(recordId: string): Promise<MedicalRecord> {
  if (!getApiBaseUrl()) {
    const record = mockRecords.find((candidate) => candidate.recordId === recordId);
    if (!record) {
      throw new ApiError('Không tìm thấy bệnh án.', 404);
    }
    if (record.status === 'completed') {
      throw new ApiError('Bệnh án đã hoàn tất.', 409);
    }
    if (!record.review?.confirmed) {
      throw new ApiError('Cần xác nhận đã kiểm tra nội dung trước khi hoàn tất.', 422);
    }
    const now = new Date().toISOString();
    record.status = 'completed';
    record.completedAt = now;
    record.completedBy = CURRENT_DOCTOR;
    record.savedAt = now;
    record.audit = [{ title: 'Hoàn tất bệnh án', by: CURRENT_DOCTOR, at: now }, ...record.audit];
    // Copy drafted by the agent: the design shows a hint text for the next visit but no field to write it.
    record.nextStep = record.followUp?.summary ? `Theo dõi theo tóm tắt buổi khám. ${record.followUp.summary}` : 'Hẹn tái khám theo lịch đã đặt.';
    return copyRecord(record);
  }
  return request<MedicalRecord>(`/records/${encodeURIComponent(recordId)}/complete`, { method: 'POST' });
}
