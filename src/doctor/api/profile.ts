import { File as FileSystemFile } from 'expo-file-system';

import { MOCK_ACCOUNT } from '@/doctor/api/auth';
import type { PickedFile } from '@/doctor/api/record-files';
import { ApiError, getApiBaseUrl } from '@/shared/api/client';
import * as authService from '@/shared/api/services/auth';
import * as formTemplateService from '@/shared/api/services/form-template';
import * as profileService from '@/shared/api/services/profile';
import { clearSession, getCurrentSession } from '@/shared/auth/session';
import { getStaffProfile } from '@/shared/auth/staff-profile';

// The profile, the password change and the record templates (BS-64) use the backend once EXPO_PUBLIC_API_URL is set. The
// notification settings (BS-62) have no backend API yet (BE-5), so they stay mock in both modes.

export type DoctorProfile = {
  name: string;
  /** '' when the account signs in with something other than an email (the backend has no email field). */
  email: string;
  /**
   * "Khoa / phòng". Assigned by the hospital administrator: the doctor cannot edit it. The backend has no department
   * (BE-6), so with the backend this is the name of the doctor's branch.
   */
  department: string;
  role: string;
  /** Absent with the backend, which has no staff code (BE-6): the row is hidden. */
  staffId?: string;
  /** Link of the avatar the doctor uploaded (a short-lived signed link), absent when there is none. */
  avatarUrl?: string;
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
  /** Text button at the bottom of the card: "Tạo phiên bản mới", "Tiếp tục sửa" or "Sao chép". Absent: no button. */
  actionLabel?: string;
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
  email: 'nguyen.van.an@bvdl.vn',
  department: 'Khoa Dị ứng – Miễn dịch da',
  role: 'Bác sĩ điều trị',
  staffId: 'NV-02417',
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
  if (!getApiBaseUrl()) {
    failIfErrorScenario();
    return { source: 'mock', profile: { ...MOCK_PROFILE } };
  }

  const { person, branchName } = await getStaffProfile();
  const username = getCurrentSession()?.username ?? '';
  const profile: DoctorProfile = {
    name: person.full_name ?? '',
    email: username.includes('@') ? username : '',
    department: branchName,
    role: 'Bác sĩ',
    avatarUrl: person.avatar_url || undefined,
  };
  return { source: 'http', profile };
}

/** The backend refuses an avatar over 5 MB [Inference: same limit as the record files]; checked here before sending. */
const MAX_AVATAR_BYTES = 5 * 1024 * 1024;

/** "Đổi ảnh đại diện": `PUT /profile/avatar`, the file in the multipart field `file`. Resolves to the new link. */
export async function uploadAvatar(file: PickedFile): Promise<string | undefined> {
  if (file.fileSize !== undefined && file.fileSize > MAX_AVATAR_BYTES) {
    throw new ApiError('Ảnh lớn hơn 5 MB. Chọn ảnh nhỏ hơn.', 413);
  }
  const name = file.fileName || 'avatar.jpg';
  const form = new FormData();
  if (file.webFile) {
    form.append('file', file.webFile, name);
  } else {
    // expo/fetch cannot send React Native's `{ uri, name, type }` part: the bytes are read with expo-file-system.
    const picked = new FileSystemFile(file.uri);
    form.append('file', { name, type: file.mimeType || 'image/jpeg', bytes: () => picked.bytes() } as unknown as Blob);
  }
  const result = await profileService.uploadAvatar({ body: form });
  return result.avatar_url || undefined;
}

/** "Xoá ảnh đại diện": `DELETE /profile/avatar`. */
export async function removeAvatar(): Promise<void> {
  await profileService.deleteAvatar();
}

/** Switches of BS-62 in the design's order. */
export async function getNotificationSettings(): Promise<NotificationSetting[]> {
  if (!getApiBaseUrl()) {
    failIfErrorScenario();
  }
  // BE chưa có API (BE-5): both modes answer from the mock.
  return copySettings();
}

/**
 * Turns a switch of BS-62 on or off and returns the whole list. Throws an `ApiError` with status 403 for a locked switch
 * and 404 for an unknown one.
 */
export async function setNotificationSetting(id: string, on: boolean): Promise<NotificationSetting[]> {
  if (!getApiBaseUrl()) {
    failIfErrorScenario();
  }
  // BE chưa có API (BE-5): both modes change the mock.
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

/** Date of an ISO time as "dd/mm/yyyy" (device time zone). */
function shortDate(iso: string | null | undefined): string {
  const date = iso ? new Date(iso) : undefined;
  if (!date || Number.isNaN(date.getTime())) {
    return '';
  }
  const two = (value: number) => String(value).padStart(2, '0');
  return `${two(date.getDate())}/${two(date.getMonth() + 1)}/${date.getFullYear()}`;
}

/**
 * Record templates of BS-64 (read only). The backend (`GET /templates/all`) knows an active flag but no draft state and
 * no usage count, so a template is "published" or "retired" and the card has no action button.
 */
export async function listRecordTemplates(): Promise<RecordTemplateSummary[]> {
  if (!getApiBaseUrl()) {
    failIfErrorScenario();
    return MOCK_TEMPLATES.map((template) => ({ ...template }));
  }

  const page = await formTemplateService.listTemplates({ query: { page: 1, limit: 100 } });
  return (page.content ?? []).map((template) => {
    const updated = shortDate(template.updated_at ?? template.created_at);
    return {
      id: template.code_template ?? '',
      name: template.name ?? '',
      version: template.version ? `v${template.version.replace(/^v/i, '')}` : '',
      status: template.is_active === false ? 'retired' : 'published',
      meta: [template.description, updated ? `Cập nhật ${updated}` : ''].filter(Boolean).join(' · '),
    };
  });
}

/**
 * BS-61. A wrong current password is an `ApiError` with status 401. Resolves to true when the user must sign in again.
 *
 * Backend (AUTH_CHANGE_PASSWORD): a wrong current password answers 401 with code 1007, which does not open the
 * "session expired" screen. A success revokes every token of the account, this one included, and gives no new one, so
 * the session is cleared here and the screen sends the user to sign in.
 *
 * Mock: checks the current password against the mock account (`Demo@2026`) and keeps the session. It does not change
 * the mock account, so signing in still takes `Demo@2026`.
 */
export async function changePassword(current: string, next: string): Promise<boolean> {
  if (!getApiBaseUrl()) {
    failIfErrorScenario();
    if (current !== MOCK_ACCOUNT.password) {
      throw new ApiError('Mật khẩu hiện tại không đúng.', 401);
    }
    return false;
  }

  await authService.changePassword({
    body: { current_password: current, new_password: next, confirm_password: next },
  });
  await clearSession();
  return true;
}
