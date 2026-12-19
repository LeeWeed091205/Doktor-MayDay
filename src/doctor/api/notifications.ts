import { ApiError } from '@/shared/api/client';
import type { NotificationResponse } from '@/shared/api/generated/schema';
import * as notificationService from '@/shared/api/services/notification';

// The backend (`/notifications`) keeps a plain inbox per account: title, body, type (appointment | lab_result | general),
// read flag and time. It has no urgency level, patient, countdown or detail endpoint, so every real notification is shown as
// an "info" row. The urgent alert detail (BS-51) stays in the code for when the backend sends such alerts (docs/tasks/BE-requests.md).

export type NotificationLevel = 'urgent' | 'review' | 'info';
/** "Chưa xem" / "Đã xem" / "Đã xử trí" tag of BS-50. */
export type NotificationStatus = 'unseen' | 'seen' | 'handled';

export type NotificationItem = {
  id: string;
  level: NotificationLevel;
  /** Name of an `AntIcon` (without the "Icon" prefix of the design), e.g. 'WarningFilled'. */
  iconName: string;
  title: string;
  /** Free text of the notification when it has no patient (every notification from the backend). */
  body?: string;
  patientName: string;
  /** Patient code (BN-…) or, for record events, the record code (HS-…): the design shows whichever it has after the name. */
  patientCode: string;
  recordId?: string;
  /** Who raised it: "Bệnh nhân gửi" / "Hệ thống". */
  source: string;
  /** Display label: "09:32", "Hôm qua, 16:20" or "12/12, 08:05". */
  sourceTime: string;
  /** Time the backend created it (ISO), for grouping into "Hôm nay" and "Trước đó"; empty when the backend sent none. */
  createdAt: string;
  /** Backend type (`appointment | lab_result | general`); picks the picture of the card. */
  type: string;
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

const PAGE_SIZE = 50;

/** Icon (`ant-icon-paths`) by the backend notification type. */
const TYPE_ICON: Record<string, string> = {
  appointment: 'CalendarOutlined',
  lab_result: 'ExperimentOutlined',
  general: 'BellOutlined',
};

const two = (value: number) => String(value).padStart(2, '0');

/** "09:32" today, "Hôm qua, 16:20" yesterday, "12/12, 08:05" before that. */
function formatSourceTime(iso: string | null | undefined, now = new Date()): string {
  if (!iso) {
    return '';
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  const clock = `${two(date.getHours())}:${two(date.getMinutes())}`;
  const dayStart = (value: Date) => new Date(value.getFullYear(), value.getMonth(), value.getDate()).getTime();
  const days = Math.round((dayStart(now) - dayStart(date)) / 86_400_000);
  if (days <= 0) {
    return clock;
  }
  return days === 1 ? `Hôm qua, ${clock}` : `${two(date.getDate())}/${two(date.getMonth() + 1)}, ${clock}`;
}

/** True when `iso` falls on the same calendar day as `now`. A missing or invalid time counts as earlier. */
export function isToday(iso: string, now = new Date()): boolean {
  const date = new Date(iso);
  return !Number.isNaN(date.getTime()) && date.toDateString() === now.toDateString();
}

function detailFromDto(dto: NotificationResponse): NotificationDetail {
  const read = dto.is_read === true;
  return {
    id: String(dto.id ?? ''),
    level: 'info',
    iconName: TYPE_ICON[dto.type ?? ''] ?? 'BellOutlined',
    title: dto.title ?? '',
    body: dto.body ?? '',
    patientName: '',
    patientCode: '',
    recordId: undefined,
    source: 'Hệ thống',
    sourceTime: formatSourceTime(dto.created_at),
    createdAt: dto.created_at ?? '',
    type: dto.type ?? '',
    status: read ? 'seen' : 'unseen',
    unread: !read,
    symptoms: [],
    message: dto.body ?? '',
    photoCount: 0,
    steps: [],
  };
}

function itemFromDto(dto: NotificationResponse): NotificationItem {
  const { id, level, iconName, title, body, patientName, patientCode, recordId, source, sourceTime, createdAt, type, status, unread } =
    detailFromDto(dto);
  return { id, level, iconName, title, body, patientName, patientCode, recordId, source, sourceTime, createdAt, type, status, unread };
}

/** Inbox of BS-50: `GET /notifications`. */
export async function listNotifications(): Promise<NotificationsResult> {
  const page = await notificationService.getNotifications({ query: { page: 1, page_size: PAGE_SIZE } });
  return { items: (page.content ?? []).map(itemFromDto) };
}

/** One notification for BS-51. Throws an `ApiError` with status 404 when it does not exist. */
export async function getNotification(id: string): Promise<NotificationDetail> {
  // The backend has no endpoint for one notification: it is looked up in the inbox.
  const page = await notificationService.getNotifications({ query: { page: 1, page_size: PAGE_SIZE } });
  const found = (page.content ?? []).find((candidate) => String(candidate.id) === id);
  if (!found) {
    throw new ApiError('Không tìm thấy thông báo.', 404);
  }
  return detailFromDto(found);
}

/**
 * "Xác nhận đã xem" of BS-51: an unseen alert becomes seen and read. Safe to call twice.
 * Throws an `ApiError` with status 404 when the notification does not exist.
 */
export async function acknowledgeNotification(id: string): Promise<NotificationDetail> {
  return detailFromDto(await notificationService.setRead({ params: { id: Number(id) } }));
}

/** "Xoá" on a row of BS-50: `DELETE /notifications/{id}`. */
export async function deleteNotification(id: string): Promise<void> {
  await notificationService.deleteNotification({ params: { id: Number(id) } });
}

/**
 * Number on the bell of the worklist: the unread notifications among the newest ones. Undefined (no badge) when the count
 * cannot be read: a bell must never break the screen it sits on.
 */
export async function countUnreadNotifications(): Promise<number | undefined> {
  try {
    const page = await notificationService.getNotifications({ query: { page: 1, page_size: PAGE_SIZE } });
    return (page.content ?? []).filter((notification) => notification.is_read !== true).length;
  } catch {
    return undefined;
  }
}
