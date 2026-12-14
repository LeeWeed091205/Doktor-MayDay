import { MOCK_ACCOUNT } from '@/doctor/api/auth';
import { ApiError, getApiBaseUrl, request } from '@/shared/api/client';
import { isRealApiEnabled } from '@/shared/api/http';
import { getBranch, getEmployeeProfileRecord, getPersonProfile } from '@/shared/api/profile';

// ASSUMPTION (blocker B2): the backend contract is not published yet. The paths (/profile, /profile/notification-settings,
// /record-templates, POST /profile/password) and the field names below are placeholders until the real API is agreed.

export type DoctorProfile = {
  name: string;
  /** Phone number: the backend has no email for an account. */
  contact: string;
  /** Name of the branch the account is assigned to by the administrator: the doctor cannot edit it. */
  branch: string;
};

export type ProfileResult = {
  source: 'mock' | 'http';
  profile: DoctorProfile;
};

/** BS-62 groups: "LOẠI THÔNG BÁO" and "RIÊNG TƯ". */
export type NotificationSettingGroup = 'types' | 'privacy';

export type NotificationSetting = {
  id: string;
  group: NotificationSettingGroup;
  title: string;
  subtitle?: string;
  on: boolean;
  /** A locked switch is fixed by hospital policy and cannot be changed. */
  locked: boolean;
};

export type RecordTemplateStatus = 'published' | 'draft' | 'retired';

/** One card of BS-64. Display only for now: the doctor cannot edit templates from the app yet. */
export type RecordTemplateSummary = {
  id: string;
  name: string;
  /** "v2.1". */
  version: string;
  status: RecordTemplateStatus;
  /** "128 hồ sơ đang dùng · Cập nhật 01/09/2026". */
  meta: string;
  /** Text button at the bottom of the card: "Tạo phiên bản mới", "Tiếp tục sửa" or "Sao chép". */
  actionLabel: string;
};

/** `ApiError` only carries message and status; the profile screens also show the trace ID. */
export class ProfileApiError extends ApiError {
  /** Trace ID of the failed request. */
  readonly traceId?: string;

  constructor(message: string, status: number, details: { traceId?: string } = {}) {
    super(message, status);
    this.name = 'ProfileApiError';
    this.traceId = details.traceId;
  }
}

/** Mock scenarios, picked from the dev screen `/dev/profile`. They only affect the mock branch. */
export type ProfileScenario = 'normal' | 'error';

const MOCK_PROFILE: DoctorProfile = {
  name: 'BS. Nguyễn Văn An',
  contact: '0901 234 567',
  branch: 'Chi nhánh trung tâm',
};

function createMockSettings(): NotificationSetting[] {
  return [
    {
      id: 'urgent',
      group: 'types',
      title: 'Cảnh báo khẩn từ bệnh nhân',
      subtitle: 'Luôn bật theo quy định bệnh viện',
      on: true,
      locked: true,
    },
    { id: 'assigned', group: 'types', title: 'Hồ sơ mới được gán', on: true, locked: false },
    { id: 'photos', group: 'types', title: 'Ảnh và tự khai từ bệnh nhân', on: true, locked: false },
    { id: 'lab', group: 'types', title: 'Kết quả xét nghiệm', on: true, locked: false },
    { id: 'sound', group: 'types', title: 'Âm thanh', on: false, locked: false },
    {
      id: 'hide-name',
      group: 'privacy',
      title: 'Ẩn tên bệnh nhân trên màn hình khoá',
      subtitle: 'Chỉ hiện mã hồ sơ · theo chính sách bảo mật',
      on: true,
      locked: true,
    },
  ];
}

const MOCK_TEMPLATES: RecordTemplateSummary[] = [
  {
    id: 'tpl-first-v21',
    name: 'Mày đay mạn tính · Lần khám đầu',
    version: 'v2.1',
    status: 'published',
    meta: '128 hồ sơ đang dùng · Cập nhật 01/09/2026',
    actionLabel: 'Tạo phiên bản mới',
  },
  {
    id: 'tpl-first-v22',
    name: 'Mày đay mạn tính · Lần khám đầu',
    version: 'v2.2',
    status: 'draft',
    meta: 'Chưa dùng · Sửa lần cuối hôm qua',
    actionLabel: 'Tiếp tục sửa',
  },
  {
    id: 'tpl-follow-v13',
    name: 'Mày đay mạn tính · Tái khám',
    version: 'v1.3',
    status: 'published',
    meta: '64 hồ sơ đang dùng · Cập nhật 12/08/2026',
    actionLabel: 'Tạo phiên bản mới',
  },
  {
    id: 'tpl-acute-v10',
    name: 'Mày đay cấp',
    version: 'v1.0',
    status: 'retired',
    meta: '41 hồ sơ cũ · Ngừng 30/06/2026',
    actionLabel: 'Sao chép',
  },
];

// Mock state lives in memory: a switched setting must still be switched when the screen is opened again.
let mockSettings = createMockSettings();
let mockScenario: ProfileScenario = 'normal';

export function setProfileScenario(scenario: ProfileScenario): void {
  mockScenario = scenario;
}

export function getProfileScenario(): ProfileScenario {
  return mockScenario;
}

/** Back to the initial settings and the 'normal' scenario. */
export function resetProfileMock(): void {
  mockSettings = createMockSettings();
  mockScenario = 'normal';
}

function failIfErrorScenario(): void {
  if (mockScenario === 'error') {
    throw new ProfileApiError('Máy chủ trả lỗi 503.', 503, { traceId: 'c93e-12ab' });
  }
}

function copySettings(): NotificationSetting[] {
  return mockSettings.map((setting) => ({ ...setting }));
}

/** Doctor profile for BS-60. Mock data while EXPO_PUBLIC_API_URL is unset, the real endpoint once it is set. */
export async function getProfile(): Promise<ProfileResult> {
  if (isRealApiEnabled()) {
    // The backend's profile is a person record and an employee record that only holds the branch id; the name of the branch
    // comes from GET /branches/{id}. It has no email, department, role or staff code, so none of them is shown.
    const [person, employee] = await Promise.all([getPersonProfile(), getEmployeeProfileRecord()]);
    const branch = await getBranch(employee.branch_id);
    return {
      source: 'http',
      profile: { name: person.full_name, contact: person.phone_number ?? '—', branch: branch.branch_name },
    };
  }

  if (!getApiBaseUrl()) {
    failIfErrorScenario();
    return { source: 'mock', profile: { ...MOCK_PROFILE } };
  }

  const profile = await request<DoctorProfile>('/profile');
  return { source: 'http', profile };
}

/** Switches of BS-62 in the design's order. */
export async function getNotificationSettings(): Promise<NotificationSetting[]> {
  if (!getApiBaseUrl()) {
    failIfErrorScenario();
    return copySettings();
  }

  return request<NotificationSetting[]>('/profile/notification-settings');
}

/**
 * Turns a switch of BS-62 on or off and returns the whole list. Throws an `ApiError` with status 403 for a locked switch
 * and 404 for an unknown one.
 */
export async function setNotificationSetting(id: string, on: boolean): Promise<NotificationSetting[]> {
  if (!getApiBaseUrl()) {
    failIfErrorScenario();
    const setting = mockSettings.find((candidate) => candidate.id === id);
    if (!setting) {
      throw new ApiError('Không tìm thấy cài đặt.', 404);
    }
    if (setting.locked) {
      throw new ApiError('Cài đặt này do bệnh viện quy định, không đổi được.', 403);
    }
    setting.on = on;
    return copySettings();
  }

  return request<NotificationSetting[]>(`/profile/notification-settings/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ on }),
  });
}

/** Record templates of BS-64 (read only). */
export async function listRecordTemplates(): Promise<RecordTemplateSummary[]> {
  if (!getApiBaseUrl()) {
    failIfErrorScenario();
    return MOCK_TEMPLATES.map((template) => ({ ...template }));
  }

  return request<RecordTemplateSummary[]>('/record-templates');
}

/**
 * BS-61. The mock only checks the current password against the mock account (`Demo@2026`); a wrong one is an
 * `ApiError` with status 401. It does not change the mock account, so signing in still takes `Demo@2026`.
 */
export async function changePassword(current: string, next: string): Promise<void> {
  if (!getApiBaseUrl()) {
    failIfErrorScenario();
    if (current !== MOCK_ACCOUNT.password) {
      throw new ApiError('Mật khẩu hiện tại không đúng.', 401);
    }
    return;
  }

  await request<unknown>('/profile/password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ current, next }),
  });
}
