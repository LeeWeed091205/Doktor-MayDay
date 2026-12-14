import { ADMIN_MOCK_ACCOUNT } from '@/admin/api/auth';
import { adminRequest } from '@/admin/api/scenario';
import { ApiError } from '@/shared/api/client';

// ASSUMPTION (B2): the backend has not published a contract, so this is a mock. The events, counts and names are the
// example data of AD-50 to AD-54 in the design; they are fictional. Patients appear only as a shortened patient_uuid
// ("BN 7f3a…c21") or a masked code, never by name or phone.

export const AUDIT_ACTIONS = ['Tạo', 'Sửa', 'Xoá', 'Xem PII', 'Xuất', 'Xuất bản', 'Khoá'] as const;
export const AUDIT_ROLES = ['Bác sĩ', 'Quản trị', 'NCV', 'Bệnh nhân'] as const;

export type AuditAction = (typeof AUDIT_ACTIONS)[number];
export type AuditRole = (typeof AUDIT_ROLES)[number];
export type AuditRange = 'today' | '7d' | '30d' | 'custom';

/** An empty `actions` or `roles` means "any". `resource` is only shown by AD-53 (the design lists no resources). */
export type AuditFilter = {
  range: AuditRange;
  actions: AuditAction[];
  roles: AuditRole[];
  resource: string;
  query: string;
};

export type AuditEvent = {
  id: string;
  /** Shortened event id as AD-51 shows it. */
  displayId: string;
  /** "09:40", local time. */
  time: string;
  action: AuditAction;
  actor: string;
  actorRole: AuditRole;
  target: string;
};

export type AuditChange = { field: string; from: string; to: string };

export type AuditEventDetail = AuditEvent & {
  /** "bs.an · Bác sĩ điều trị". */
  actorLabel: string;
  /** "18/10/2026 09:40:12". */
  occurredAt: string;
  /** ISO 8601 UTC, "2026-10-18T02:40:12Z". */
  occurredAtUtc: string;
  /** Only known for the event the design draws. */
  ipDevice?: string;
  fields: { label: string; value: string }[];
  reason?: string;
  changes?: AuditChange[];
};

export type PiiAccess = {
  id: string;
  viewer: string;
  /** "BN 7f3a…c21": the patient_uuid, shortened. */
  patientRef: string;
  time: string;
  /** `null`: the viewer wrote no purpose (AD-52 shows "(không ghi)"). */
  purpose: string | null;
  afterHours: boolean;
};

export type PiiAccessList = {
  rangeLabel: string;
  total: number;
  afterHoursCount: number;
  items: PiiAccess[];
};

export type AuditExportInput = {
  filter: AuditFilter;
  format: 'csv' | 'json';
  reason: string;
  signed: boolean;
};

/** The filter AD-50 shows when it opens (3 chips: "Hôm nay", "Sửa, Xoá, Xuất", "Bác sĩ"). */
export const DEFAULT_AUDIT_FILTER: AuditFilter = {
  range: 'today',
  actions: ['Sửa', 'Xoá', 'Xuất'],
  roles: ['Bác sĩ'],
  resource: 'Tất cả',
  query: '',
};

/** Shown by AD-54 in the notice about the retention limit. ASSUMPTION: 5 years back from 18/10/2026, as AD-54 writes it. */
export const RETENTION_START_LABEL = '18/10/2021';

// ASSUMPTION: "7d" and "30d" are counted back from the design's fixed day 18/10/2026; the design draws only "custom".
const RANGE_LABELS: Record<AuditRange, string> = {
  today: '18/10/2026',
  '7d': '12/10/2026 – 18/10/2026',
  '30d': '19/09/2026 – 18/10/2026',
  custom: '01/01/2020 – 18/10/2026',
};

/** Date span of a range as AD-54 writes it ("01/01/2020 – 18/10/2026"). */
export function rangeLabel(range: AuditRange): string {
  return RANGE_LABELS[range];
}

// --- AD-50 / AD-51 events ---------------------------------------------------------------------------------------

export const AUDIT_EVENT_IDS = ['evt-0940', 'evt-0931', 'evt-0920', 'evt-0742', 'evt-0715', 'evt-0214'] as const;

// ASSUMPTION: the design gives no role per user, so `actorRole` is the agent's guess from the user name. The short event
// ids other than evt-0940 are made up in the same shape.
const EVENTS: AuditEvent[] = [
  { id: 'evt-0940', displayId: 'evt_01J9X…7Q2', time: '09:40', action: 'Sửa', actor: 'bs.an', actorRole: 'Bác sĩ', target: 'Bệnh án HS-2026-00412 · B2.1' },
  { id: 'evt-0931', displayId: 'evt_01J9X…6M4', time: '09:31', action: 'Xem PII', actor: 'bs.hoa', actorRole: 'Bác sĩ', target: 'BN 7f3a…c21 · mục đích: khám' },
  { id: 'evt-0920', displayId: 'evt_01J9X…5K1', time: '09:20', action: 'Xuất bản', actor: 'tran.thu.ha', actorRole: 'Quản trị', target: 'Template mạn v2.1 → staging' },
  { id: 'evt-0742', displayId: 'evt_01J9W…9D8', time: '07:42', action: 'Khoá', actor: 'tran.thu.ha', actorRole: 'Quản trị', target: 'Tài khoản bs.minh · 5 lần sai' },
  { id: 'evt-0715', displayId: 'evt_01J9W…4B6', time: '07:15', action: 'Tạo', actor: 'le.tan.01', actorRole: 'Bác sĩ', target: 'Bệnh nhân DL-2026-0••211' },
  { id: 'evt-0214', displayId: 'evt_01J9V…2H3', time: '02:14', action: 'Xuất', actor: 'ncv.quang', actorRole: 'NCV', target: 'Dataset CSU-2026 · 240 hồ sơ' },
];

function sameSet(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((item) => b.includes(item));
}

function isDefaultFilter(filter: AuditFilter): boolean {
  return (
    filter.range === DEFAULT_AUDIT_FILTER.range &&
    sameSet(filter.actions, DEFAULT_AUDIT_FILTER.actions) &&
    sameSet(filter.roles, DEFAULT_AUDIT_FILTER.roles) &&
    filter.resource === DEFAULT_AUDIT_FILTER.resource &&
    filter.query.trim() === DEFAULT_AUDIT_FILTER.query
  );
}

// --- Events written by the admin app (admin-manage) ----------------------------------------------------------------------

// ASSUMPTION: the backend has not published a contract (B2). The real call that records an event is async; this mock
// store lives in memory (lost on reload), so `logAdminEvent` is synchronous and a caller invokes it inside its own
// `adminRequest` callback. `listAuditEvents`, `getAuditEvent` and `listPiiAccess` read this store before the fixed rows.

export type LogAdminEventInput = {
  action: AuditAction;
  /** What the action touched, e.g. "BN 7f3a…c21". */
  target: string;
  reason?: string;
  /** Set for "Xem PII": adds a row to the PII access list (AD-52). */
  piiAccess?: { patientRef: string; purpose: string };
};

/** Newest first. */
const loggedEvents: AuditEventDetail[] = [];
const loggedPiiAccess: PiiAccess[] = [];
let loggedCount = 0;

// ASSUMPTION: the design does not say what "ngoài giờ" means; before 07:00 or from 19:00 is the agent's choice.
const WORK_START_HOUR = 7;
const WORK_END_HOUR = 19;

/**
 * Records one admin action in the mock log and returns it. The actor is the signed-in mock admin (`ADMIN_MOCK_ACCOUNT`):
 * the session carries no user name, only a display name.
 */
export function logAdminEvent(input: LogAdminEventInput): AuditEvent {
  loggedCount += 1;
  const now = new Date();
  const time = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
  const actor = ADMIN_MOCK_ACCOUNT.username;

  const event: AuditEvent = {
    id: `evt-live-${loggedCount}`,
    displayId: `evt_live…${String(loggedCount).padStart(3, '0')}`,
    time,
    action: input.action,
    actor,
    actorRole: 'Quản trị',
    target: input.target,
  };

  loggedEvents.unshift({
    ...event,
    actorLabel: `${actor} · Quản trị`,
    occurredAt: `${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()} ${time}:${pad(now.getSeconds())}`,
    occurredAtUtc: `${now.toISOString().slice(0, 19)}Z`,
    fields: [],
    reason: input.reason,
  });

  if (input.piiAccess) {
    loggedPiiAccess.unshift({
      id: `pii-live-${loggedCount}`,
      viewer: actor,
      patientRef: input.piiAccess.patientRef,
      time,
      purpose: input.piiAccess.purpose,
      afterHours: now.getHours() < WORK_START_HOUR || now.getHours() >= WORK_END_HOUR,
    });
  }

  return event;
}

function matchEvents(filter: AuditFilter): AuditEvent[] {
  // ASSUMPTION [Inference]: the list AD-50 draws holds "Xem PII", "Khoá" and "Tạo" although the chips say "Sửa, Xoá, Xuất"
  // and "Bác sĩ". So the default filter returns all 6 rows; any other filter really filters the 6 rows. `range` filters
  // nothing, because the mock data only has today. Events logged by the app come first, with the same rules.
  if (isDefaultFilter(filter)) {
    return [...loggedEvents, ...EVENTS];
  }

  const query = filter.query.trim().toLowerCase();
  return [...loggedEvents, ...EVENTS].filter(
    (event) =>
      (filter.actions.length === 0 || filter.actions.includes(event.action)) &&
      (filter.roles.length === 0 || filter.roles.includes(event.actorRole)) &&
      (query === '' || event.actor.toLowerCase().includes(query) || event.target.toLowerCase().includes(query)),
  );
}

/** AD-50. The `empty` scenario returns no events. */
export function listAuditEvents(filter: AuditFilter): Promise<{ items: AuditEvent[]; total: number }> {
  return adminRequest(
    () => {
      const items = matchEvents(filter);
      return { items, total: items.length };
    },
    () => ({ items: [], total: 0 }),
  );
}

/**
 * AD-53 button "Xem n sự kiện" and AD-54 "Số sự kiện".
 * ASSUMPTION: 42 is the figure the design prints on the AD-53 button, which belongs to the default filter; 184230 is the
 * figure AD-54 prints for its range (01/01/2020 – 18/10/2026), here the "custom" range. Any other filter counts the rows.
 * Both figures are the design's examples, so they do not include events written by `logAdminEvent` (admin-manage).
 */
export function countAuditEvents(filter: AuditFilter): Promise<number> {
  return adminRequest(() => {
    if (isDefaultFilter(filter)) {
      return 42;
    }
    if (filter.range === 'custom') {
      return 184230;
    }
    return matchEvents(filter).length;
  });
}

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

/** 18/10/2026 at `time` (local, UTC+7) as an ISO 8601 UTC string without seconds: "07:42" -> "2026-10-18T00:42Z". */
function toUtcIso(time: string): string {
  const [hours, minutes] = time.split(':').map(Number);
  const utc = new Date(Date.UTC(2026, 9, 18, hours - 7, minutes));
  return `${utc.getUTCFullYear()}-${pad(utc.getUTCMonth() + 1)}-${pad(utc.getUTCDate())}T${pad(utc.getUTCHours())}:${pad(utc.getUTCMinutes())}Z`;
}

function detailOf(event: AuditEvent): AuditEventDetail {
  if (event.id === 'evt-0940') {
    return {
      ...event,
      actorLabel: 'bs.an · Bác sĩ điều trị',
      occurredAt: '18/10/2026 09:40:12',
      occurredAtUtc: '2026-10-18T02:40:12Z',
      ipDevice: '10.20.4.31 · iPhone 14',
      fields: [{ label: 'encounter_id', value: 'enc_8c21…4af' }],
      reason: 'Bệnh nhân khai lại thời gian',
      changes: [
        { field: 'thoi_gian_khoi_phat', from: '10 tuần', to: '12 tuần' },
        { field: 'nguon_du_lieu', from: 'Bệnh nhân tự khai', to: 'BS chỉnh sửa' },
      ],
    };
  }

  // ASSUMPTION: the design draws the detail of one event only. The others show what the list knows (time, actor, target);
  // seconds, IP, device, reason and changes are unknown, so they are left out instead of invented.
  return {
    ...event,
    actorLabel: `${event.actor} · ${event.actorRole}`,
    occurredAt: `18/10/2026 ${event.time}`,
    occurredAtUtc: toUtcIso(event.time),
    fields: [],
  };
}

/** AD-51. An unknown id fails with a 404, which the screen does not retry. */
export function getAuditEvent(id: string): Promise<AuditEventDetail> {
  return adminRequest(() => {
    // An event the app logged keeps its own detail (it has a reason and no changes).
    const logged = loggedEvents.find((item) => item.id === id);
    if (logged) {
      return logged;
    }

    const event = EVENTS.find((item) => item.id === id);
    if (!event) {
      throw new ApiError('Không tìm thấy sự kiện.', 404);
    }
    return detailOf(event);
  });
}

// --- AD-52 PII access ---------------------------------------------------------------------------------------------

function piiData(): PiiAccessList {
  // The accesses the app logged come first; they add to the design's totals (86 and 6).
  return {
    rangeLabel: '7 ngày qua',
    total: 86 + loggedPiiAccess.length,
    afterHoursCount: 6 + loggedPiiAccess.filter((access) => access.afterHours).length,
    // ASSUMPTION: the design marks no row as "ngoài giờ"; all four are late evening, so all four are flagged.
    items: [
      ...loggedPiiAccess,
      { id: 'pii-1', viewer: 'bs.hoa', patientRef: 'BN 7f3a…c21', time: '23:52', purpose: 'Khám định kỳ', afterHours: true },
      { id: 'pii-2', viewer: 'bs.hoa', patientRef: 'BN 2b91…0ae', time: '23:49', purpose: 'Khám định kỳ', afterHours: true },
      { id: 'pii-3', viewer: 'bs.hoa', patientRef: 'BN 5e02…b17', time: '23:47', purpose: null, afterHours: true },
      { id: 'pii-4', viewer: 'bs.lan', patientRef: 'BN 91cd…44f', time: '22:10', purpose: 'Cấp cứu', afterHours: true },
    ],
  };
}

/** AD-52. The `empty` scenario returns no accesses and zero counts. */
export function listPiiAccess(): Promise<PiiAccessList> {
  return adminRequest(piiData, () => ({ ...piiData(), total: 0, afterHoursCount: 0, items: [] }));
}

/** AD-52 "Gắn cờ để xem xét". The mock only waits; nothing is stored. */
export function flagPiiAccess(): Promise<void> {
  return adminRequest(() => undefined);
}

// --- AD-54 export -----------------------------------------------------------------------------------------------------

/** AD-54 "Gửi yêu cầu xuất". A blank reason is refused, as the screen also disables the button. */
export async function requestAuditExport(input: AuditExportInput): Promise<{ requestId: string; needsAuditorApproval: boolean }> {
  if (input.reason.trim() === '') {
    throw new ApiError('Cần nhập lý do.', 400);
  }

  return adminRequest(() => ({
    requestId: 'exp_01J9X…3R7',
    // ASSUMPTION: only the custom range reaches past the retention limit, so only it needs the auditor.
    needsAuditorApproval: input.filter.range === 'custom',
  }));
}
