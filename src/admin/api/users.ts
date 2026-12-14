import * as backendAccounts from '@/admin/api/backend/accounts';
import * as backendPatients from '@/admin/api/backend/patients';
import * as backendRoles from '@/admin/api/backend/roles';
import { adminRequest } from '@/admin/api/scenario';
import { ApiError, getApiBaseUrl } from '@/shared/api/client';
import { shortenUuid } from '@/admin/logic/pii';
import type { AntIconName } from '@/shared/components/icons/ant-icon-paths';

// ASSUMPTION: the backend has not published a contract yet (B2), so the user APIs of the admin app are mocks. The accounts,
// counts and codes are the example data of AD-20, AD-23, AD-25 and AD-26 in the design; they are fictional. Every function
// goes through `adminRequest`, so the `fail` and `empty` scenarios of `/dev/admin` reach these screens too.

// --- Doctors (AD-20) ---------------------------------------------------------------------------------------------------

export type AccountStatus = 'active' | 'locked' | 'no-2fa';

export const ACCOUNT_STATUS_LABEL: Record<AccountStatus, string> = {
  active: 'Hoạt động',
  locked: 'Đã khoá',
  'no-2fa': 'Chưa bật 2FA',
};

export type DoctorAccount = {
  id: string;
  username: string;
  name: string;
  initials: string;
  unit: string;
  roleLabel: string;
  status: AccountStatus;
};

// ASSUMPTION [Inference]: the user names `tran.lan` and `vu.quang` are the agent's; the design gives none for them.
// `nguyen.van.an` (AD-21), `le.thi.hoa` (AD-37) and `bs.minh` (AD-10, AD-72) come from the SPEC.
// This store is shared with admin-manage-02 and -03, which add the functions that write to it.
const doctorStore: DoctorAccount[] = [
  { id: 'doctor-an', username: 'nguyen.van.an', name: 'BS. Nguyễn Văn An', initials: 'AN', unit: 'Khoa Dị ứng', roleLabel: 'Bác sĩ điều trị', status: 'active' },
  { id: 'doctor-hoa', username: 'le.thi.hoa', name: 'BS. Lê Thị Hoa', initials: 'LH', unit: 'Khoa Dị ứng', roleLabel: 'Trưởng khoa', status: 'active' },
  { id: 'doctor-minh', username: 'bs.minh', name: 'BS. Phạm Minh', initials: 'PM', unit: 'Khám bệnh', roleLabel: 'Bác sĩ điều trị', status: 'locked' },
  { id: 'doctor-lan', username: 'tran.lan', name: 'BS. Trần Lan', initials: 'TL', unit: 'Khoa Dị ứng', roleLabel: 'Bác sĩ trực', status: 'active' },
  { id: 'doctor-quang', username: 'vu.quang', name: 'BS. Vũ Quang', initials: 'VQ', unit: 'Nhi', roleLabel: 'Bác sĩ điều trị', status: 'no-2fa' },
];

/** A doctor who asked for an account (AD-23). `note` is a warning such as a missing licence. */
export type PendingAccount = {
  id: string;
  name: string;
  initials: string;
  unit: string;
  /** "16/10". */
  submittedAt: string;
  staffCode: string | null;
  note: string | null;
};

// Shared with admin-manage-02, which reads and writes it (approve, reject). This plan only counts it.
const pendingStore: PendingAccount[] = [
  { id: 'pending-ngo-tuan', name: 'BS. Ngô Tuấn', initials: 'NT', unit: 'Khoa Dị ứng', submittedAt: '16/10', staffCode: '04127', note: null },
  { id: 'pending-ho-phuong', name: 'BS. Hồ Phương', initials: 'HP', unit: 'Khám bệnh', submittedAt: '17/10', staffCode: '04203', note: null },
  { id: 'pending-dang-khoa', name: 'BS. Đặng Khoa', initials: 'DK', unit: 'Nhi', submittedAt: '17/10', staffCode: null, note: 'Thiếu chứng chỉ hành nghề' },
];

/** `null` means "any" for `unit` and `status`. */
export type DoctorFilter = {
  unit: string | null;
  status: AccountStatus | null;
  query: string;
};

/** The two chips AD-20 draws when it opens: "Khoa Dị ứng ✕" and "Hoạt động ✕". */
export const DEFAULT_DOCTOR_FILTER: DoctorFilter = { unit: 'Khoa Dị ứng', status: 'active', query: '' };

export const DOCTOR_UNIT_OPTIONS = ['Khoa Dị ứng', 'Khám bệnh', 'Nhi'] as const;

/** No unit and no status: the backend list opens with it, since the mock's units ("Khoa Dị ứng") are not branches. */
export const NO_DOCTOR_FILTER: DoctorFilter = { unit: null, status: null, query: '' };

/** The filter AD-20 opens with: the design's two chips for the mock, none with the backend. */
export function initialDoctorFilter(): DoctorFilter {
  return getApiBaseUrl() ? NO_DOCTOR_FILTER : DEFAULT_DOCTOR_FILTER;
}

export function isDefaultDoctorFilter(filter: DoctorFilter): boolean {
  return (
    filter.unit === DEFAULT_DOCTOR_FILTER.unit && filter.status === DEFAULT_DOCTOR_FILTER.status && filter.query === ''
  );
}

// Vietnamese letters with marks -> the plain letter. A table, not `String.prototype.normalize`: [Unverified] Hermes may
// lack full `normalize` support.
const FOLD_GROUPS: [string, string][] = [
  ['a', 'àáạảãâầấậẩẫăằắặẳẵ'],
  ['e', 'èéẹẻẽêềếệểễ'],
  ['i', 'ìíịỉĩ'],
  ['o', 'òóọỏõôồốộổỗơờớợởỡ'],
  ['u', 'ùúụủũưừứựửữ'],
  ['y', 'ỳýỵỷỹ'],
  ['d', 'đ'],
];

const FOLD_MAP: Record<string, string> = {};
for (const [plain, marked] of FOLD_GROUPS) {
  for (const char of marked) {
    FOLD_MAP[char] = plain;
  }
}

/** "Nguyễn Văn An" -> "nguyen van an": lower case and without Vietnamese marks, for searching. */
export function fold(text: string): string {
  let result = '';
  for (const char of text.toLowerCase()) {
    result += FOLD_MAP[char] ?? char;
  }
  return result;
}

/**
 * AD-20. `pendingCount` is the number on the "Tài khoản chờ duyệt" card. The `empty` scenario returns no doctors and no
 * pending accounts.
 * ASSUMPTION [Inference]: the design lists 5 doctors although its two chips are on ("Khoa Dị ứng" and "Hoạt động"; the list
 * has "Khám bệnh", "Đã khoá" and "Chưa bật 2FA" rows). So the default filter returns the whole store; any other filter
 * really filters by `unit` (equal), `status` (equal) and `query` (name or user name, ignoring case and marks).
 */
export function listDoctors(filter: DoctorFilter): Promise<{ items: DoctorAccount[]; pendingCount: number }> {
  if (getApiBaseUrl()) return backendAccounts.listDoctors(filter);
  return adminRequest(
    () => {
      if (isDefaultDoctorFilter(filter)) {
        return { items: [...doctorStore], pendingCount: pendingStore.length };
      }

      const query = fold(filter.query.trim());
      const items = doctorStore.filter(
        (doctor) =>
          (filter.unit === null || doctor.unit === filter.unit) &&
          (filter.status === null || doctor.status === filter.status) &&
          (query === '' || fold(doctor.name).includes(query) || fold(doctor.username).includes(query)),
      );
      return { items, pendingCount: pendingStore.length };
    },
    () => ({ items: [], pendingCount: 0 }),
  );
}

// --- Patients (AD-25): masked list, PII only after a reason -----------------------------------------------------------------

export type PatientStatus = 'active' | 'stopped' | 'deletion-requested';

const PATIENT_STATUS_LABEL: Record<PatientStatus, string> = {
  active: 'Hoạt động',
  stopped: 'Ngừng theo dõi',
  'deletion-requested': 'Yêu cầu xoá',
};

/** A row of AD-25. It holds no name, phone number or full HIS code: those exist only in `PatientPii`. */
export type PatientListItem = {
  patientUuid: string;
  /** "7f3a…c21". */
  shortUuid: string;
  status: PatientStatus;
  statusLabel: string;
  /** "DL-2026-0••127". */
  hisMasked: string;
  /** "09•• ••• 421". */
  phoneMasked: string;
};

/** What the admin sees after giving a reason. Fictional. */
export type PatientPii = {
  patientUuid: string;
  fullName: string;
  phone: string;
  hisCode: string;
};

type PatientRecord = PatientListItem & PatientPii;

// ASSUMPTION: the full names, phone numbers and HIS codes are made up to fit the masks of AD-25 ("DL-2026-0••127" is
// "DL-2026-041127", "09•• ••• 421" is "0912 345 421"). The full values stay in this store and never reach the list.
const PATIENT_ROWS: {
  patientUuid: string;
  status: PatientStatus;
  hisMasked: string;
  phoneMasked: string;
  fullName: string;
  phone: string;
  hisCode: string;
}[] = [
  { patientUuid: '7f3a1b6e-4d02-4c8a-9e17-3b5f0a8d2c21', status: 'active', hisMasked: 'DL-2026-0••127', phoneMasked: '09•• ••• 421', fullName: 'Nguyễn Thị Mai', phone: '0912 345 421', hisCode: 'DL-2026-041127' },
  { patientUuid: '2b91c4d7-4a38-4e6b-8f02-9d1e7a3c60ae', status: 'active', hisMasked: 'DL-2026-0••098', phoneMasked: '03•• ••• 765', fullName: 'Lê Hoàng Nam', phone: '0338 902 765', hisCode: 'DL-2026-017098' },
  { patientUuid: '91cd08a2-4e15-4b93-a6d4-1f2c8e5b944f', status: 'stopped', hisMasked: 'DL-2025-1••342', phoneMasked: '09•• ••• 110', fullName: 'Phạm Quốc Bảo', phone: '0987 654 110', hisCode: 'DL-2025-158342' },
  { patientUuid: '5e02f9b3-4c64-4a7d-b8e5-6a0d3c92eb17', status: 'deletion-requested', hisMasked: 'DL-2026-0••211', phoneMasked: '08•• ••• 532', fullName: 'Võ Ngọc Anh', phone: '0865 123 532', hisCode: 'DL-2026-063211' },
];

const patientStore: PatientRecord[] = PATIENT_ROWS.map((row) => ({
  ...row,
  shortUuid: shortenUuid(row.patientUuid),
  statusLabel: PATIENT_STATUS_LABEL[row.status],
}));

// The design's "1.284 hồ sơ".
const PATIENT_TOTAL = 1284;

function toListItem(record: PatientRecord): PatientListItem {
  return {
    patientUuid: record.patientUuid,
    shortUuid: record.shortUuid,
    status: record.status,
    statusLabel: record.statusLabel,
    hisMasked: record.hisMasked,
    phoneMasked: record.phoneMasked,
  };
}

/**
 * AD-25. `query` matches the patient_uuid (full or shortened) or the full HIS code, ignoring case. The `empty` scenario
 * returns no rows.
 * ASSUMPTION: the mock store holds 4 of the 1.284 records, so `total` stays 1284 for an empty `query` and is the number of
 * matching rows for any other `query`.
 */
export function listPatients(query: string): Promise<{ total: number; items: PatientListItem[] }> {
  if (getApiBaseUrl()) return backendPatients.listPatients(query);
  return adminRequest(
    () => {
      const needle = query.trim().toLowerCase();
      if (needle === '') {
        return { total: PATIENT_TOTAL, items: patientStore.map(toListItem) };
      }

      const items = patientStore
        .filter(
          (record) =>
            record.patientUuid.toLowerCase().includes(needle) ||
            record.shortUuid.toLowerCase().includes(needle) ||
            record.hisCode.toLowerCase().includes(needle),
        )
        .map(toListItem);
      return { total: items.length, items };
    },
    () => ({ total: 0, items: [] }),
  );
}

/**
 * Opens the PII of one patient. A blank reason is refused (400) and an unknown id fails with 404. The access is written to
 * the log first ("Xem PII", seen again in AD-50 and AD-52); the PII is returned only after that.
 */
export function revealPatientPii(patientUuid: string, reason: string): Promise<PatientPii> {
  if (getApiBaseUrl()) return backendPatients.revealPatientPii(patientUuid, reason);
  return adminRequest(() => {
    if (reason.trim() === '') {
      throw new ApiError('Cần nhập lý do.', 400);
    }

    const record = patientStore.find((item) => item.patientUuid === patientUuid);
    if (!record) {
      throw new ApiError('Không tìm thấy hồ sơ.', 404);
    }

    return { patientUuid: record.patientUuid, fullName: record.fullName, phone: record.phone, hisCode: record.hisCode };
  });
}

// --- Researchers (AD-26) ----------------------------------------------------------------------------------------------------

export type ResearcherAccount = {
  id: string;
  name: string;
  initials: string;
  /** "Đề tài CSU-2026 · hết hạn 31/12/2026". */
  scope: string;
  access: 'Chỉ xem ẩn danh' | 'Xem + xuất';
};

const researcherStore: ResearcherAccount[] = [
  { id: 'researcher-quang', name: 'Lê Quang', initials: 'QN', scope: 'Đề tài CSU-2026 · hết hạn 31/12/2026', access: 'Chỉ xem ẩn danh' },
  { id: 'researcher-thao', name: 'Phạm Thảo', initials: 'TT', scope: 'Điều phối viên · CSU-2026', access: 'Xem + xuất' },
  { id: 'researcher-hoang', name: 'Nguyễn Hoàng', initials: 'HV', scope: 'Đề tài Mày đay cấp · hết hạn 30/11', access: 'Chỉ xem ẩn danh' },
];

/**
 * AD-26. ASSUMPTION: the SPEC says "4 tài khoản" but draws 3 rows, so the mock keeps 3 rows and `total: 4`. The `empty`
 * scenario returns no rows.
 */
export function listResearchers(): Promise<{ total: number; items: ResearcherAccount[] }> {
  return adminRequest(
    () => ({ total: 4, items: [...researcherStore] }),
    () => ({ total: 0, items: [] }),
  );
}

// --- Account detail and actions (AD-21, AD-22, AD-23, AD-24) -----------------------------------------------------------------

/** AD-21: a doctor account with the lines of the detail card. The backend has only `phoneMasked`; the card hides the rest. */
export type DoctorDetail = DoctorAccount & {
  specialty?: string;
  email?: string;
  /** "09•• ••• 289". */
  phoneMasked: string;
  /** "09:12 hôm nay". */
  lastLogin?: string;
  /** "tran.thu.ha · 02/03/2026". */
  createdBy?: string;
  twoFactorEnabled?: boolean;
  /** Events of the last 30 days, shown as "128 sự kiện 30 ngày". */
  activityCount30d?: number;
};

/** What the detail card holds besides `DoctorAccount`, plus the full phone number that only the edit form reads. */
type DoctorExtra = Required<Omit<DoctorDetail, keyof DoctorAccount | 'phoneMasked'>> & { phone: string };

// ASSUMPTION [Inference]: only `doctor-an` has detail in the SPEC (AD-21). The other four are made up in the same shape
// (e-mail `<name>@bvdl.vn`, a masked phone, no 2FA for the `no-2fa` account). The full phone numbers are fictional.
const doctorExtraStore: Record<string, DoctorExtra> = {
  'doctor-an': { specialty: 'Dị ứng – Miễn dịch', email: 'an.nv@bvdl.vn', phone: '0912 345 289', lastLogin: '09:12 hôm nay', createdBy: 'tran.thu.ha · 02/03/2026', twoFactorEnabled: true, activityCount30d: 128 },
  'doctor-hoa': { specialty: 'Dị ứng – Miễn dịch', email: 'hoa.lt@bvdl.vn', phone: '0903 221 517', lastLogin: '08:40 hôm nay', createdBy: 'tran.thu.ha · 02/03/2026', twoFactorEnabled: true, activityCount30d: 96 },
  'doctor-minh': { specialty: 'Da liễu', email: 'minh.p@bvdl.vn', phone: '0338 417 604', lastLogin: '12/10/2026', createdBy: 'tran.thu.ha · 02/03/2026', twoFactorEnabled: true, activityCount30d: 41 },
  'doctor-lan': { specialty: 'Dị ứng – Miễn dịch', email: 'lan.t@bvdl.vn', phone: '0977 100 338', lastLogin: '07:55 hôm nay', createdBy: 'tran.thu.ha · 02/03/2026', twoFactorEnabled: true, activityCount30d: 87 },
  'doctor-quang': { specialty: 'Nhi khoa', email: 'quang.v@bvdl.vn', phone: '0865 222 972', lastLogin: '16/10/2026', createdBy: 'tran.thu.ha · 02/03/2026', twoFactorEnabled: false, activityCount30d: 12 },
};

/** "0912 345 289" -> "09•• ••• 289", the mask AD-21 and AD-25 draw. */
function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  return `${digits.slice(0, 2)}•• ••• ${digits.slice(-3)}`;
}

function findDoctor(id: string): DoctorAccount {
  const doctor = doctorStore.find((item) => item.id === id);
  if (!doctor) {
    throw new ApiError('Không tìm thấy tài khoản.', 404);
  }
  return doctor;
}

function requireReason(reason: string): void {
  if (reason.trim() === '') {
    throw new ApiError('Cần nhập lý do.', 400);
  }
}

/** AD-21. An unknown id fails with 404. */
export function getDoctorDetail(id: string): Promise<DoctorDetail> {
  if (getApiBaseUrl()) return backendAccounts.getDoctorDetail(id);
  return adminRequest(() => {
    const doctor = findDoctor(id);
    const { phone, ...extra } = doctorExtraStore[id];
    return { ...doctor, ...extra, phoneMasked: maskPhone(phone) };
  });
}

/** A doctor waiting for approval (AD-23) with the grey line under the name. */
export type PendingAccountItem = PendingAccount & { detail: string };

function toPendingItem(item: PendingAccount): PendingAccountItem {
  // "Khoa Dị ứng · gửi 16/10 · mã NV 04127", or the warning note when the staff code is missing.
  const last = item.staffCode ? `mã NV ${item.staffCode}` : (item.note ?? '').toLowerCase();
  return { ...item, detail: `${item.unit} · gửi ${item.submittedAt} · ${last}` };
}

/** AD-23. The `empty` scenario returns no one. */
export function listPendingAccounts(): Promise<PendingAccountItem[]> {
  return adminRequest(
    () => pendingStore.map(toPendingItem),
    () => [],
  );
}

function findPending(id: string): { index: number; item: PendingAccount } {
  const index = pendingStore.findIndex((item) => item.id === id);
  if (index < 0) {
    throw new ApiError('Không tìm thấy tài khoản chờ duyệt.', 404);
  }
  return { index, item: pendingStore[index] };
}

// ASSUMPTION: an approved account takes the user name from the name ("BS. Ngô Tuấn" -> "ngo.tuan"), the role "Bác sĩ điều
// trị" and the status "Chưa bật 2FA" (the doctor has not signed in yet). The specialty follows the unit; all of it is fictional.
const SPECIALTY_BY_UNIT: Record<string, string> = {
  'Khoa Dị ứng': 'Dị ứng – Miễn dịch',
  'Khám bệnh': 'Da liễu',
  Nhi: 'Nhi khoa',
};

/** "BS. Ngô Tuấn" -> "Ngô Tuấn". */
function stripTitle(name: string): string {
  return name.replace(/^BS\.\s*/, '');
}

/** AD-23 "Duyệt": moves the doctor from the pending list into the accounts. No reason is asked (ASSUMPTION in the screen). */
export function approveAccount(id: string): Promise<void> {
  return adminRequest(() => {
    const { index, item } = findPending(id);
    const username = fold(stripTitle(item.name)).split(/\s+/).join('.');

    pendingStore.splice(index, 1);
    doctorStore.push({
      id: `doctor-${username.replace(/\./g, '-')}`,
      username,
      name: item.name,
      initials: item.initials,
      unit: item.unit,
      roleLabel: 'Bác sĩ điều trị',
      status: 'no-2fa',
    });
    doctorExtraStore[`doctor-${username.replace(/\./g, '-')}`] = {
      specialty: SPECIALTY_BY_UNIT[item.unit] ?? 'Da liễu',
      email: `${username}@bvdl.vn`,
      phone: '0900 000 000',
      lastLogin: 'Chưa đăng nhập',
      createdBy: 'tran.thu.ha · hôm nay',
      twoFactorEnabled: false,
      activityCount30d: 0,
    };
  });
}

/**
 * AD-23 "Từ chối": a blank reason is refused (400). The SPEC says the registrant gets an e-mail; the backend does that, so the
 * mock only writes the log.
 */
export function rejectAccount(id: string, reason: string): Promise<void> {
  return adminRequest(() => {
    requireReason(reason);
    const { index } = findPending(id);

    pendingStore.splice(index, 1);
  });
}

/** AD-24. A blank reason is refused (400). `requireTwoFactor` is the ticked "Bắt buộc bật lại 2FA" of the sheet. */
export function resetDoctorPassword(id: string, input: { reason: string; requireTwoFactor: boolean }): Promise<void> {
  return adminRequest(() => {
    requireReason(input.reason);
    findDoctor(id);

    if (input.requireTwoFactor) {
      doctorExtraStore[id].twoFactorEnabled = false;
    }
  });
}

/**
 * AD-21 "Bắt buộc bật lại 2FA". ASSUMPTION [Inference]: it needs a reason too, since AD-24 says every sensitive action does.
 */
export function requireTwoFactorReenable(id: string, reason: string): Promise<void> {
  return adminRequest(() => {
    requireReason(reason);
    findDoctor(id);

    doctorExtraStore[id].twoFactorEnabled = false;
  });
}

/** AD-21 "Khoá tài khoản": a blank reason is refused (400), a locked account fails with 409. */
export function lockDoctorAccount(id: string, reason: string): Promise<void> {
  if (getApiBaseUrl()) return backendAccounts.setAccountActive(id, false, reason);
  return adminRequest(() => {
    requireReason(reason);
    const doctor = findDoctor(id);
    if (doctor.status === 'locked') {
      throw new ApiError('Tài khoản đã bị khoá.', 409);
    }

    doctor.status = 'locked';
  });
}

/** "Mở khoá tài khoản" (task 2.2): a blank reason is refused (400). */
export function unlockDoctorAccount(id: string, reason: string): Promise<void> {
  if (getApiBaseUrl()) return backendAccounts.setAccountActive(id, true, reason);
  return adminRequest(() => {
    requireReason(reason);
    const doctor = findDoctor(id);
    doctor.status = 'active';
  });
}

/** Step 1 of AD-22: the seven fields. `phone` is typed by the admin ("0987 654 321"). */
export type DoctorDraft = {
  fullName: string;
  username: string;
  unit: string;
  specialty: string;
  email: string;
  phone: string;
  role: string;
};

/** The values AD-22 shows when it opens for a new doctor. */
export const EMPTY_DOCTOR_DRAFT: DoctorDraft = {
  fullName: '',
  username: '',
  unit: 'Khoa Dị ứng',
  specialty: 'Da liễu',
  email: '',
  phone: '',
  role: 'Bác sĩ điều trị',
};

// ASSUMPTION: the SPEC gives only the default of each choice; the sets are the agent's, taken from AD-20, AD-21 and AD-27.
export const DOCTOR_SPECIALTY_OPTIONS = ['Da liễu', 'Dị ứng – Miễn dịch', 'Nhi khoa'] as const;
export const DOCTOR_ROLE_OPTIONS = ['Bác sĩ điều trị', 'Trưởng khoa', 'Bác sĩ trực'] as const;

/** The draft of an existing doctor, to fill the edit form (AD-22 in edit mode). */
export function getDoctorDraft(id: string): Promise<DoctorDraft> {
  if (getApiBaseUrl()) return backendAccounts.getDoctorDraft(id);
  return adminRequest(() => {
    const doctor = findDoctor(id);
    const extra = doctorExtraStore[id];
    return {
      fullName: stripTitle(doctor.name),
      username: doctor.username,
      unit: doctor.unit,
      specialty: extra.specialty,
      email: extra.email,
      phone: extra.phone,
      role: doctor.roleLabel,
    };
  });
}

/**
 * AD-22 step 1: checks the e-mail and the user name against the existing accounts (`excludeId` is the doctor being edited).
 * The e-mail sentence is the one AD-29 uses; the user name sentence is the agent's (Needs designer sign-off).
 */
export function checkDoctorDraftConflicts(
  draft: DoctorDraft,
  excludeId?: string,
): Promise<{ email?: string; username?: string }> {
  // The backend has no check before saving: a taken user name or phone comes back from the save itself.
  if (getApiBaseUrl()) return Promise.resolve({});
  return adminRequest(
    () => findDraftConflicts(draft, excludeId),
    () => ({}),
  );
}

// The synchronous check behind `checkDoctorDraftConflicts`; `createDoctor` runs it again inside its own request.
function findDraftConflicts(draft: DoctorDraft, excludeId?: string): { email?: string; username?: string } {
  const email = draft.email.trim().toLowerCase();
  const username = draft.username.trim().toLowerCase();
  const conflicts: { email?: string; username?: string } = {};

  for (const doctor of doctorStore) {
    if (doctor.id === excludeId) {
      continue;
    }
    if (email !== '' && doctorExtraStore[doctor.id]?.email.toLowerCase() === email) {
      conflicts.email = 'Email trùng với tài khoản có sẵn';
    }
    if (username !== '' && doctor.username.toLowerCase() === username) {
      conflicts.username = 'Tên đăng nhập đã được dùng';
    }
  }
  return conflicts;
}

/** "Đỗ Thị Mai" -> "ĐM": first letter of the first and the last word. */
function initialsOf(fullName: string): string {
  const words = fullName.trim().split(/\s+/);
  const first = words[0]?.charAt(0) ?? '';
  const last = words.length > 1 ? words[words.length - 1].charAt(0) : '';
  return `${first}${last}`.toUpperCase();
}

/** AD-22 edit mode. The user name is not changed (ASSUMPTION in the form: it is read-only when editing). */
export function updateDoctor(id: string, draft: DoctorDraft): Promise<void> {
  if (getApiBaseUrl()) return backendAccounts.updateDoctor(id, draft);
  return adminRequest(() => {
    const doctor = findDoctor(id);

    doctor.name = `BS. ${draft.fullName.trim()}`;
    doctor.initials = initialsOf(draft.fullName);
    doctor.unit = draft.unit;
    doctor.roleLabel = draft.role;
    const extra = doctorExtraStore[id];
    extra.specialty = draft.specialty;
    extra.email = draft.email.trim();
    extra.phone = draft.phone.trim();
  });
}

// --- Roles and permission matrix (AD-27, AD-28, AD-22 step 2) ------------------------------------------------------------------

/** The mock uses the six role keys of AD-27 ('treating-doctor', ...); the backend uses its numeric `role_id` as a string. */
export type RoleId = string;

/** A row of AD-27. `description` is the whole grey line ("24 người · bệnh án được gán"). */
export type RoleItem = {
  id: RoleId;
  name: string;
  description: string;
  icon: AntIconName;
  memberCount: number;
  /** Backend only: the code (`bac_si`), the description alone, and whether it is one of the four roles the app signs in with. */
  roleName?: string;
  roleDescription?: string;
  builtIn?: boolean;
};

const roleStore: RoleItem[] = [
  { id: 'system-admin', name: 'Quản trị hệ thống', description: '2 người · toàn quyền trừ ánh xạ PII', icon: 'CrownOutlined', memberCount: 2 },
  { id: 'treating-doctor', name: 'Bác sĩ điều trị', description: '24 người · bệnh án được gán', icon: 'MedicineBoxOutlined', memberCount: 24 },
  { id: 'department-head', name: 'Trưởng khoa', description: '3 người · xem toàn khoa', icon: 'TeamOutlined', memberCount: 3 },
  { id: 'researcher', name: 'Nghiên cứu viên', description: '4 người · dữ liệu ẩn danh', icon: 'ExperimentOutlined', memberCount: 4 },
  { id: 'auditor', name: 'Auditor', description: '1 người · chỉ đọc nhật ký + ánh xạ', icon: 'AuditOutlined', memberCount: 1 },
  { id: 'patient', name: 'Bệnh nhân', description: '1.284 · hồ sơ của mình', icon: 'UserOutlined', memberCount: 1284 },
];

/** AD-27. The `empty` scenario returns no roles. */
export function listRoles(): Promise<RoleItem[]> {
  if (getApiBaseUrl()) return backendRoles.listRoles();
  return adminRequest(
    () => roleStore.map((role) => ({ ...role })),
    () => [],
  );
}

// ASSUMPTION [Inference]: AD-27 has six roles and no "Bác sĩ trực"; the doctor form (plan 02) offers it, so it maps to the
// doctor role, the nearest one. The label of any other value falls back to "Bác sĩ điều trị" too.
/** "Bác sĩ điều trị" -> `treating-doctor`, "Trưởng khoa" -> `department-head`, "Bác sĩ trực" -> `treating-doctor`. */
export function roleIdForLabel(label: string): RoleId {
  return label === 'Trưởng khoa' ? 'department-head' : 'treating-doctor';
}

// --- Permissions of a role (AD-28, task 2.1) -----------------------------------------------------------------------------------
// The backend has a flat list of permissions, each in a group (`permission_group`); a role holds a set of them. The screen draws
// one block per group and one checkbox row per permission.

export type RolePermissionItem = {
  id: string;
  label: string;
  /** A grey second line, e.g. the code of the permission. Empty for none. */
  description: string;
  granted: boolean;
};

export type RolePermissionGroup = { key: string; label: string; items: RolePermissionItem[] };

export type RolePermissions = { role: RoleItem; groups: RolePermissionGroup[] };

// The mock keeps the old matrix of AD-28 (a row per resource, a tick per action); every ticked cell is one permission
// "Bệnh án được gán · Xem", so the mock still runs with the new screen.
type MockAction = 'view' | 'edit' | 'delete' | 'export';

const MOCK_ACTIONS: readonly MockAction[] = ['view', 'edit', 'delete', 'export'];

const MOCK_ACTION_LABEL: Record<MockAction, string> = { view: 'Xem', edit: 'Sửa', delete: 'Xoá', export: 'Xuất' };

type MockPermissionRow = { id: string; label: string; allowed: Record<MockAction, boolean> };

type MockPermissionGroup = { key: string; label: string; rows: MockPermissionRow[] };

function permissionRow(id: string, label: string, actions: MockAction[]): MockPermissionRow {
  return {
    id,
    label,
    allowed: {
      view: actions.includes('view'),
      edit: actions.includes('edit'),
      delete: actions.includes('delete'),
      export: actions.includes('export'),
    },
  };
}

function permissionGroups(records: MockPermissionRow[]): MockPermissionGroup[] {
  return [
    { key: 'records', label: 'Bệnh án', rows: records },
    { key: 'templates', label: 'Template', rows: [] },
    { key: 'logs', label: 'Nhật ký', rows: [] },
  ];
}

// ASSUMPTION [Inference]: the SPEC of AD-28 lists the ticks of "Bác sĩ điều trị" only; the columns come from the x position of
// each "✓" in the design. The other five roles, and the groups "Template" and "Nhật ký" of every role, have no data in the
// SPEC, so their lists are empty.
const permissionStore: Record<string, MockPermissionGroup[]> = {
  'system-admin': permissionGroups([]),
  'treating-doctor': permissionGroups([
    permissionRow('assigned-records', 'Bệnh án được gán', ['view', 'edit']),
    permissionRow('department-records', 'Bệnh án cùng khoa', ['view']),
    permissionRow('lesion-images', 'Ảnh tổn thương', ['view', 'edit']),
    permissionRow('lab-results', 'Kết quả xét nghiệm', ['view']),
    permissionRow('uas7-aas7', 'UAS7 / AAS7', ['view']),
    permissionRow('patient-pii', 'PII bệnh nhân', ['view']),
    permissionRow('anonymous-dataset', 'Dataset ẩn danh', []),
  ]),
  'department-head': permissionGroups([]),
  researcher: permissionGroups([]),
  auditor: permissionGroups([]),
  patient: permissionGroups([]),
};

function findRole(roleId: RoleId): RoleItem {
  const role = roleStore.find((item) => item.id === roleId);
  if (!role) {
    throw new ApiError('Không tìm thấy vai trò.', 404);
  }
  return role;
}

function mockPermissionId(group: MockPermissionGroup, row: MockPermissionRow, action: MockAction): string {
  return `${group.key}:${row.id}:${action}`;
}

/** AD-28 (and step 2 of AD-22). An unknown role fails with 404. The result is a copy: editing it does not change the store. */
export function getRolePermissions(roleId: RoleId): Promise<RolePermissions> {
  if (getApiBaseUrl()) return backendRoles.getRolePermissions(roleId);
  return adminRequest(() => {
    const role = findRole(roleId);
    const groups = (permissionStore[roleId] ?? [])
      .map((group) => ({
        key: group.key,
        label: group.label,
        items: group.rows.flatMap((row) =>
          MOCK_ACTIONS.map((action) => ({
            id: mockPermissionId(group, row, action),
            label: `${row.label} · ${MOCK_ACTION_LABEL[action]}`,
            description: '',
            granted: row.allowed[action],
          })),
        ),
      }))
      .filter((group) => group.items.length > 0);
    return { role: { ...role }, groups };
  });
}

/**
 * AD-28 "Lưu thay đổi": `grantedIds` is the whole set of ticked permissions. A blank reason is refused (400). Returns the number
 * of people the role has: the change applies to all of them at once.
 */
export function saveRolePermissions(roleId: RoleId, grantedIds: string[], reason: string): Promise<{ affectedMembers: number }> {
  if (getApiBaseUrl()) return backendRoles.saveRolePermissions(roleId, grantedIds, reason);
  return adminRequest(() => {
    requireReason(reason);
    const role = findRole(roleId);
    const granted = new Set(grantedIds);
    for (const group of permissionStore[roleId] ?? []) {
      for (const row of group.rows) {
        for (const action of MOCK_ACTIONS) {
          row.allowed[action] = granted.has(mockPermissionId(group, row, action));
        }
      }
    }
    return { affectedMembers: role.memberCount };
  });
}

// --- CSV import (AD-29) ----------------------------------------------------------------------------------------------------

export type CsvDryRunResult = {
  fileName: string;
  totalRows: number;
  validRows: number;
  errors: { line: number; message: string }[];
};

/** The one file the mock can "read": the project has no file picker (no `expo-document-picker`). */
export const SAMPLE_CSV_FILE_NAME = 'bac-si-khoa-nhi.csv';

/** AD-29 dry run: nothing is written to `doctorStore`. The mock returns the numbers of the design for any file name. */
export function runCsvDryRun(fileName: string): Promise<CsvDryRunResult> {
  return adminRequest(() => ({
    fileName,
    totalRows: 48,
    validRows: 43,
    errors: [
      { line: 12, message: 'Email trùng với tài khoản có sẵn' },
      { line: 19, message: 'Thiếu khoa / phòng' },
      { line: 27, message: 'SĐT sai định dạng' },
      { line: 33, message: 'Vai trò “BS trực đêm” không có trong danh mục' },
      { line: 41, message: 'Thiếu khoa / phòng' },
    ],
  }));
}

/**
 * AD-29 "Nhập 43 dòng hợp lệ": only the valid rows count, the error rows do not cancel the import.
 * ASSUMPTION: the 43 accounts are not added to `doctorStore`, so the sample list of AD-20 stays short; the call only reports
 * the number and writes the log.
 */
export function importValidCsvRows(fileName: string): Promise<{ imported: number }> {
  return adminRequest(() => {
    const imported = 43;
    return { imported };
  });
}

/** The error rows as CSV text (RFC 4180): header `dong,loi`, every value in double quotes, `"` doubled, lines end with `\n`. */
export function buildErrorRowsCsv(result: CsvDryRunResult): string {
  const quote = (value: string | number) => `"${String(value).replace(/"/g, '""')}"`;
  return ['dong,loi', ...result.errors.map((error) => `${quote(error.line)},${quote(error.message)}`)].join('\n');
}

// --- Create a doctor (AD-22 step 2) --------------------------------------------------------------------------------------------

let newDoctorCount = 0;

/**
 * AD-22 "Tạo tài khoản". A blank reason is refused (400); an e-mail or user name that is taken fails with 409. The doctor goes
 * into `doctorStore` (so `listDoctors` shows it) and `doctorExtraStore` (so `getDoctorDetail` works).
 * ASSUMPTION [Inference]: the status is "Chưa bật 2FA", since the SPEC says the 2FA guide goes out by e-mail. The permissions
 * ticked in step 2 are not stored: the mock has no per-account permissions.
 */
export function createDoctor(draft: DoctorDraft, options: { reason: string }): Promise<DoctorAccount> {
  return adminRequest(() => {
    requireReason(options.reason);
    const conflicts = findDraftConflicts(draft);
    if (conflicts.email || conflicts.username) {
      throw new ApiError('Email hoặc tên đăng nhập đã được dùng.', 409);
    }

    newDoctorCount += 1;
    const username = draft.username.trim();
    const doctor: DoctorAccount = {
      id: `doctor-new-${newDoctorCount}`,
      username,
      name: `BS. ${draft.fullName.trim()}`,
      initials: initialsOf(draft.fullName),
      unit: draft.unit,
      roleLabel: draft.role,
      status: 'no-2fa',
    };

    doctorStore.push(doctor);
    doctorExtraStore[doctor.id] = {
      specialty: draft.specialty,
      email: draft.email.trim(),
      phone: draft.phone.trim(),
      lastLogin: 'Chưa đăng nhập',
      createdBy: 'tran.thu.ha · hôm nay',
      twoFactorEnabled: false,
      activityCount30d: 0,
    };

    return { ...doctor };
  });
}
