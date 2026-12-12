import { ApiError, getApiBaseUrl, request } from '@/shared/api/client';

// ASSUMPTION: the backend has not published a contract yet. This shape, the `/worklist` paths and the status values
// follow the 2026-12-02 brief (worklist item: patient, record ID, status, created date) and the BS-10..BS-13 design.
// Replace when BE delivers OpenAPI.
export type WorklistStatus = 'pending' | 'in_progress' | 'completed';

export type WorklistItem = {
  id: string;
  patientName: string;
  recordId: string;
  status: WorklistStatus;
  /** ISO 8601 date-time. */
  createdAt: string;
  // Optional fields below are the detail shown by the list card and BS-11; the list needs only the ones above.
  /** ISO 8601 date-time of the last change; the list card shows it for records in progress. */
  updatedAt?: string;
  patientCode?: string;
  gender?: string;
  /** ISO 8601 date (yyyy-mm-dd). */
  birthDate?: string;
  /** Already masked by the server, e.g. "0912 ••• 456". */
  phoneMasked?: string;
  templateName?: string;
  createdBy?: string;
  assignedDoctor?: string;
  /** Text after the record ID on the list card: who created a pending record, or progress such as "Đã điền 6/10 bước". */
  source?: string;
  previousVisits?: number;
  latestUas7?: number;
  selfReportedPhotos?: number;
  selfReported?: { label: string; value: string }[];
};

export type WorklistResult = {
  source: 'mock' | 'http';
  items: WorklistItem[];
};

/** `ApiError` only carries message and status; the worklist screens need a little more (BS-10b, BS-13). */
export class WorklistApiError extends ApiError {
  /** BS-10b: trace ID of the failed request. */
  readonly traceId?: string;
  /** BS-10b: time of the last successful sync, shown as "Dữ liệu hiển thị là bản đồng bộ lúc …". */
  readonly syncedAt?: string;
  /** BS-13: doctor who already accepted the record. */
  readonly resolvedBy?: string;
  /** BS-13: time the record was accepted. */
  readonly resolvedAt?: string;

  constructor(
    message: string,
    status: number,
    details: { traceId?: string; syncedAt?: string; resolvedBy?: string; resolvedAt?: string } = {},
  ) {
    super(message, status);
    this.name = 'WorklistApiError';
    this.traceId = details.traceId;
    this.syncedAt = details.syncedAt;
    this.resolvedBy = details.resolvedBy;
    this.resolvedAt = details.resolvedAt;
  }
}

/** Mock scenarios, picked from the dev screen `/dev/worklist`. They only affect the mock branch. */
export type WorklistScenario = 'normal' | 'empty' | 'error' | 'conflict';

const CURRENT_DOCTOR = 'BS. Nguyễn Văn An';

/** ISO date-time for "<daysAgo> days ago at HH:mm" on this device, so the mock always reads "today" and "yesterday". */
function at(daysAgo: number, time: string): string {
  const [hours, minutes] = time.split(':').map(Number);
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  date.setHours(hours, minutes, 0, 0);
  return date.toISOString();
}

// Fictional data only: never put real patient information here.
function createMockItems(): WorklistItem[] {
  return [
    {
      id: '1',
      patientName: 'Trần Thị Bình',
      recordId: 'HS-2026-00412',
      status: 'pending',
      createdAt: at(0, '08:45'),
      patientCode: 'BN-000123',
      gender: 'Nữ',
      birthDate: '1992-05-12',
      phoneMasked: '0912 ••• 456',
      templateName: 'Mày đay mạn · Lần đầu · v2.1',
      createdBy: 'Bệnh nhân (qua app)',
      assignedDoctor: CURRENT_DOCTOR,
      source: 'Bệnh nhân tạo qua app',
      previousVisits: 2,
      latestUas7: 24,
      selfReportedPhotos: 3,
      // Sample values from the BS-11 design (selfReport in the design script); pending the plan 03 checkpoint.
      selfReported: [
        { label: 'Thời gian khởi phát', value: '12 tuần' },
        { label: 'Biểu hiện', value: 'Sẩn phù + phù mạch' },
        { label: 'Hiện tại có sẩn phù', value: 'Có' },
        { label: 'Yếu tố làm nặng', value: 'Stress, NSAIDs' },
        { label: 'UAS7 gần nhất', value: '24 / 42 (02/10)' },
      ],
    },
    {
      id: '2',
      patientName: 'Lê Văn Cường',
      recordId: 'HS-2026-00413',
      status: 'pending',
      createdAt: at(0, '09:10'),
      patientCode: 'BN-000131',
      gender: 'Nam',
      birthDate: '1985-11-03',
      phoneMasked: '0903 ••• 218',
      templateName: 'Mày đay cấp · Lần đầu · v2.1',
      createdBy: 'Bệnh nhân (qua app)',
      assignedDoctor: CURRENT_DOCTOR,
      source: 'Bệnh nhân tạo qua app',
      previousVisits: 0,
      latestUas7: 18,
      selfReportedPhotos: 1,
      selfReported: [
        { label: 'Thời gian khởi phát', value: '3 ngày' },
        { label: 'Biểu hiện', value: 'Sẩn phù' },
      ],
    },
    {
      id: '3',
      patientName: 'Phạm Thu Hà',
      recordId: 'HS-2026-00414',
      status: 'pending',
      createdAt: at(0, '09:32'),
      patientCode: 'BN-000140',
      gender: 'Nữ',
      birthDate: '1999-02-27',
      phoneMasked: '0987 ••• 654',
      templateName: 'Mày đay mạn · Tái khám · v2.1',
      createdBy: 'Lễ tân',
      assignedDoctor: CURRENT_DOCTOR,
      source: 'Lễ tân tạo',
      previousVisits: 4,
      latestUas7: 12,
      selfReportedPhotos: 0,
      selfReported: [],
    },
    {
      id: '4',
      patientName: 'Nguyễn Minh Khôi',
      recordId: 'HS-2026-00405',
      status: 'in_progress',
      createdAt: at(1, '14:20'),
      updatedAt: at(1, '16:05'),
      patientCode: 'BN-000098',
      gender: 'Nam',
      birthDate: '1978-07-19',
      phoneMasked: '0935 ••• 772',
      templateName: 'Mày đay mạn · Tái khám · v2.1',
      createdBy: 'Lễ tân',
      assignedDoctor: CURRENT_DOCTOR,
      source: 'Đã điền 9/10 bước',
    },
    {
      id: '5',
      patientName: 'Đỗ Thị Lan',
      recordId: 'HS-2026-00406',
      status: 'in_progress',
      createdAt: at(1, '15:05'),
      updatedAt: at(0, '07:52'),
      patientCode: 'BN-000101',
      gender: 'Nữ',
      birthDate: '1990-01-08',
      phoneMasked: '0968 ••• 331',
      templateName: 'Mày đay cấp · Lần đầu · v2.1',
      createdBy: 'Bệnh nhân (qua app)',
      assignedDoctor: CURRENT_DOCTOR,
      source: 'Đã điền 6/10 bước',
    },
    {
      id: '6',
      patientName: 'Vũ Quang Huy',
      recordId: 'HS-2026-00407',
      status: 'in_progress',
      createdAt: at(1, '16:40'),
      updatedAt: at(1, '17:10'),
      patientCode: 'BN-000105',
      gender: 'Nam',
      birthDate: '2001-09-14',
      phoneMasked: '0977 ••• 480',
      templateName: 'Mày đay mạn · Lần đầu · v2.1',
      createdBy: 'Lễ tân',
      assignedDoctor: CURRENT_DOCTOR,
      source: 'Đã điền 3/10 bước',
    },
    {
      id: '7',
      patientName: 'Hoàng Thị Mai',
      recordId: 'HS-2026-00408',
      status: 'in_progress',
      createdAt: at(0, '07:50'),
      updatedAt: at(0, '08:20'),
      patientCode: 'BN-000110',
      gender: 'Nữ',
      birthDate: '1974-12-30',
      phoneMasked: '0942 ••• 905',
      templateName: 'Mày đay mạn · Tái khám · v2.1',
      createdBy: 'Bệnh nhân (qua app)',
      assignedDoctor: CURRENT_DOCTOR,
      source: 'Đã điền 8/10 bước',
    },
    {
      id: '8',
      patientName: 'Bùi Anh Tuấn',
      recordId: 'HS-2026-00409',
      status: 'in_progress',
      createdAt: at(0, '08:15'),
      updatedAt: at(0, '09:05'),
      patientCode: 'BN-000115',
      gender: 'Nam',
      birthDate: '1996-04-21',
      phoneMasked: '0918 ••• 126',
      templateName: 'Mày đay cấp · Lần đầu · v2.1',
      createdBy: 'Lễ tân',
      assignedDoctor: CURRENT_DOCTOR,
      source: 'Đã điền 2/10 bước',
    },
  ];
}

// Mock state lives in memory: accepting a record must show up in the next getWorklist() call.
let mockItems = createMockItems();
let mockScenario: WorklistScenario = 'normal';

export function setWorklistScenario(scenario: WorklistScenario): void {
  mockScenario = scenario;
}

export function getWorklistScenario(): WorklistScenario {
  return mockScenario;
}

/** Back to the initial records and the 'normal' scenario. */
export function resetWorklistMock(): void {
  mockItems = createMockItems();
  mockScenario = 'normal';
}

/** Mock data while EXPO_PUBLIC_API_URL is unset, the real endpoint once it is set. */
export async function getWorklist(): Promise<WorklistResult> {
  if (!getApiBaseUrl()) {
    if (mockScenario === 'error') {
      throw new WorklistApiError('Máy chủ trả lỗi 503.', 503, { traceId: '7f3a-91c2', syncedAt: '09:20' });
    }
    if (mockScenario === 'empty') {
      return { source: 'mock', items: [] };
    }
    return { source: 'mock', items: mockItems.map((item) => ({ ...item })) };
  }

  const items = await request<WorklistItem[]>('/worklist');
  return { source: 'http', items };
}

/** One record for BS-11. Throws an `ApiError` with status 404 when the record does not exist. */
export async function getWorklistItem(id: string): Promise<WorklistItem> {
  if (!getApiBaseUrl()) {
    const item = mockItems.find((candidate) => candidate.id === id);
    if (!item) {
      throw new ApiError('Không tìm thấy hồ sơ.', 404);
    }
    return { ...item };
  }

  return request<WorklistItem>(`/worklist/${encodeURIComponent(id)}`);
}

/**
 * Accepts a pending record: it becomes 'in_progress' and the current doctor is in charge (BS-12).
 * Throws a `WorklistApiError` with status 409 when another doctor accepted it first (BS-13).
 */
export async function acceptWorklistItem(id: string): Promise<WorklistItem> {
  if (!getApiBaseUrl()) {
    const item = mockItems.find((candidate) => candidate.id === id);
    if (!item) {
      throw new ApiError('Không tìm thấy hồ sơ.', 404);
    }
    if (mockScenario === 'conflict') {
      // Another doctor got there first: the list that reloads afterwards shows the record as theirs (BS-13).
      if (item.status === 'pending') {
        item.status = 'in_progress';
        item.assignedDoctor = 'BS. Lê Minh Hà';
        item.updatedAt = new Date().toISOString();
        item.source = 'Đã điền 0/10 bước';
      }
      throw new WorklistApiError('Hồ sơ đã có bác sĩ nhận.', 409, { resolvedBy: 'BS. Lê Minh Hà', resolvedAt: '09:12' });
    }
    if (item.status !== 'pending') {
      throw new WorklistApiError('Hồ sơ đã có bác sĩ nhận.', 409, { resolvedBy: item.assignedDoctor });
    }
    item.status = 'in_progress';
    item.assignedDoctor = CURRENT_DOCTOR;
    item.updatedAt = new Date().toISOString();
    item.source = 'Đã điền 0/10 bước';
    return { ...item };
  }

  return request<WorklistItem>(`/worklist/${encodeURIComponent(id)}/accept`, { method: 'POST' });
}
