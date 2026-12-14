import { ApiError, getApiBaseUrl, request } from '@/shared/api/client';

// ASSUMPTION (blocker B2): the backend contract is not published yet. The paths (/notifications, /notifications/<id>,
// POST /notifications/<id>/ack) and the field names below are placeholders until the real API is agreed.

export type NotificationLevel = 'urgent' | 'review' | 'info';
/** "Chưa xem" / "Đã xem" / "Đã xử trí" tag of BS-50. */
export type NotificationStatus = 'unseen' | 'seen' | 'handled';

export type NotificationItem = {
  id: string;
  level: NotificationLevel;
  /** Name of an `AntIcon` (without the "Icon" prefix of the design), e.g. 'WarningFilled'. */
  iconName: string;
  title: string;
  patientName: string;
  /** Patient code (BN-…) or, for record events, the record code (HS-…): the design shows whichever it has after the name. */
  patientCode: string;
  recordId?: string;
  /** Who raised it: "Bệnh nhân gửi" / "Hệ thống". */
  source: string;
  /** Display label: "09:32" or "Hôm qua 16:20". */
  sourceTime: string;
  status: NotificationStatus;
  unread: boolean;
  /** "Còn 8 phút" / "Còn 3 giờ" at the right of the row (urgent and review only). */
  dueLabel?: string;
};

export type NotificationStep = {
  label: string;
  time: string;
  tone: 'error' | 'primary' | 'muted';
};

export type NotificationDetail = NotificationItem & {
  patientGender?: 'Nam' | 'Nữ';
  patientAge?: number;
  symptoms: string[];
  message: string;
  photoCount: number;
  steps: NotificationStep[];
  /** Seconds left to acknowledge when the detail screen opens (design: 08:12). */
  dueSeconds?: number;
  /** Whole window in seconds, the denominator of the progress bar. */
  dueTotalSeconds?: number;
};

export type NotificationsResult = {
  source: 'mock' | 'http';
  items: NotificationItem[];
};

/** `ApiError` only carries message and status; the notification screens also show the trace ID. */
export class NotificationApiError extends ApiError {
  /** Trace ID of the failed request. */
  readonly traceId?: string;

  constructor(message: string, status: number, details: { traceId?: string } = {}) {
    super(message, status);
    this.name = 'NotificationApiError';
    this.traceId = details.traceId;
  }
}

/** Mock scenarios, picked from the dev screen `/dev/notifications`. They only affect the mock branch. */
export type NotificationsScenario = 'normal' | 'error' | 'empty';

function createMockNotifications(): NotificationDetail[] {
  return [
    {
      id: 'nt-001',
      level: 'urgent',
      iconName: 'WarningFilled',
      title: 'Phù môi, khó thở nhẹ',
      patientName: 'Trần Thị Bình',
      patientCode: 'BN-000123',
      recordId: 'HS-2026-00412',
      source: 'Bệnh nhân gửi',
      sourceTime: '09:32',
      status: 'unseen',
      unread: true,
      dueLabel: 'Còn 8 phút',
      patientGender: 'Nữ',
      patientAge: 34,
      symptoms: ['Phù môi', 'Khó thở nhẹ', 'Sẩn phù toàn thân', 'Ngứa 9/10'],
      message: 'Khởi phát 09:05 sau khi uống ibuprofen. “Môi sưng to, thở hơi khó, nổi khắp người.”',
      photoCount: 2,
      steps: [
        { label: 'Bệnh nhân gửi cảnh báo', time: '09:32', tone: 'error' },
        { label: 'Đã gửi thông báo đẩy cho bạn', time: '09:32', tone: 'primary' },
        { label: 'Tự chuyển cho bác sĩ trực nếu quá hạn', time: '09:47', tone: 'muted' },
      ],
      dueSeconds: 492,
      dueTotalSeconds: 900,
    },
    {
      id: 'nt-002',
      level: 'review',
      iconName: 'ExclamationCircleFilled',
      title: 'UAS7 tuần này 34, vượt ngưỡng',
      patientName: 'Lê Văn Hùng',
      patientCode: 'BN-000098',
      source: 'Hệ thống',
      sourceTime: '08:15',
      status: 'seen',
      unread: true,
      dueLabel: 'Còn 3 giờ',
      symptoms: [],
      message: '',
      photoCount: 0,
      steps: [],
    },
    {
      id: 'nt-003',
      level: 'info',
      iconName: 'PictureFilled',
      title: '2 ảnh tổn thương mới',
      patientName: 'Phạm Thu Mai',
      patientCode: 'BN-000077',
      source: 'Bệnh nhân gửi',
      sourceTime: '07:40',
      status: 'handled',
      unread: false,
      symptoms: [],
      message: '',
      photoCount: 2,
      steps: [],
    },
    {
      id: 'nt-004',
      level: 'info',
      iconName: 'ExperimentOutlined',
      title: 'Đã có kết quả xét nghiệm',
      patientName: 'Nguyễn Minh Đức',
      patientCode: 'HS-2026-00391',
      source: 'Hệ thống',
      sourceTime: 'Hôm qua 16:20',
      status: 'seen',
      unread: false,
      symptoms: [],
      message: '',
      photoCount: 0,
      steps: [],
    },
    {
      id: 'nt-005',
      level: 'info',
      iconName: 'FileAddOutlined',
      title: 'Hồ sơ mới được gán cho bạn',
      patientName: 'Lê Văn Hùng',
      patientCode: 'HS-2026-00409',
      source: 'Hệ thống',
      sourceTime: 'Hôm qua 15:02',
      status: 'seen',
      unread: false,
      symptoms: [],
      message: '',
      photoCount: 0,
      steps: [],
    },
  ];
}

// Mock state lives in memory: an acknowledged alert must show as seen when the inbox is reloaded.
let mockNotifications = createMockNotifications();
let mockScenario: NotificationsScenario = 'normal';

export function setNotificationsScenario(scenario: NotificationsScenario): void {
  mockScenario = scenario;
}

export function getNotificationsScenario(): NotificationsScenario {
  return mockScenario;
}

/** Back to the initial notifications and the 'normal' scenario. */
export function resetNotificationsMock(): void {
  mockNotifications = createMockNotifications();
  mockScenario = 'normal';
}

function failIfErrorScenario(): void {
  if (mockScenario === 'error') {
    throw new NotificationApiError('Máy chủ trả lỗi 503.', 503, { traceId: 'f27b-3c19' });
  }
}

function toItem(notification: NotificationDetail): NotificationItem {
  const { id, level, iconName, title, patientName, patientCode, recordId, source, sourceTime, status, unread, dueLabel } =
    notification;
  return { id, level, iconName, title, patientName, patientCode, recordId, source, sourceTime, status, unread, dueLabel };
}

function toDetail(notification: NotificationDetail): NotificationDetail {
  return {
    ...notification,
    symptoms: [...notification.symptoms],
    steps: notification.steps.map((step) => ({ ...step })),
  };
}

/** Inbox of BS-50. Mock data while EXPO_PUBLIC_API_URL is unset, the real endpoint once it is set. */
export async function listNotifications(): Promise<NotificationsResult> {
  if (!getApiBaseUrl()) {
    failIfErrorScenario();
    const items = mockScenario === 'empty' ? [] : mockNotifications.map(toItem);
    return { source: 'mock', items };
  }

  const items = await request<NotificationItem[]>('/notifications');
  return { source: 'http', items };
}

/** One notification for BS-51. Throws an `ApiError` with status 404 when it does not exist. */
export async function getNotification(id: string): Promise<NotificationDetail> {
  if (!getApiBaseUrl()) {
    failIfErrorScenario();
    const notification = mockNotifications.find((candidate) => candidate.id === id);
    if (!notification) {
      throw new ApiError('Không tìm thấy thông báo.', 404);
    }
    return toDetail(notification);
  }

  return request<NotificationDetail>(`/notifications/${encodeURIComponent(id)}`);
}

/**
 * "Xác nhận đã xem" of BS-51: an unseen alert becomes seen and read. Safe to call twice.
 * Throws an `ApiError` with status 404 when the notification does not exist.
 */
export async function acknowledgeNotification(id: string): Promise<NotificationDetail> {
  if (!getApiBaseUrl()) {
    failIfErrorScenario();
    const notification = mockNotifications.find((candidate) => candidate.id === id);
    if (!notification) {
      throw new ApiError('Không tìm thấy thông báo.', 404);
    }
    if (notification.status === 'unseen') {
      notification.status = 'seen';
    }
    notification.unread = false;
    return toDetail(notification);
  }

  return request<NotificationDetail>(`/notifications/${encodeURIComponent(id)}/ack`, { method: 'POST' });
}
