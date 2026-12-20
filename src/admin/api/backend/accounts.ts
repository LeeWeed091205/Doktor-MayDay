import { AdminFieldError, translateErrors } from '@/admin/api/backend/errors';
import { maskPhone } from '@/admin/api/backend/patients';
import { forgetRoles, loadRoles, roleIdByName } from '@/admin/api/backend/roles';
import type { DoctorAccount, DoctorDetail, DoctorDraft, DoctorFilter } from '@/admin/api/users';
import { ApiError, isApiError } from '@/shared/api/client';
import type { AdminUserDetailsResponse, AdminUserResponse, BranchResponse } from '@/shared/api/generated/schema';
import { ResponseCode } from '@/shared/api/response-codes';
import * as adminService from '@/shared/api/services/admin';
import * as topologyService from '@/shared/api/services/topology';

// A3 and A5 on the backend: doctor accounts (task 2.2) and creating a staff account (task 2.4). An account is three rows of
// the backend: a person (`nguoi`), a staff member (`nhanvien`, with the branch) and a user (`taikhoan`, with the role).
// `DoctorAccount.id` is the `user_id`; the person and staff calls need the `person_id`, read with `getUser`.

/** Labels of the built-in roles, used when the role list cannot load. */
const BUILT_IN_ROLE_LABEL: Record<string, string> = {
  admin: 'Quản trị viên',
  bac_si: 'Bác sĩ',
  dieu_duong: 'Điều dưỡng',
  benh_nhan: 'Bệnh nhân',
};

/** "Nguyễn Văn An" -> "NA". */
function initialsOf(fullName: string): string {
  const words = fullName.trim().split(/\s+/).filter((word) => word !== '');
  const first = words[0]?.charAt(0) ?? '';
  const last = words.length > 1 ? words[words.length - 1].charAt(0) : '';
  return `${first}${last}`.toUpperCase();
}

async function roleLabel(roleName: string | undefined): Promise<string> {
  if (!roleName) {
    return '';
  }
  try {
    const role = (await loadRoles()).find((item) => item.role_name === roleName);
    if (role?.display_name) {
      return role.display_name;
    }
  } catch {
    // The label is only text: fall back to the built-in names below.
  }
  return BUILT_IN_ROLE_LABEL[roleName] ?? roleName;
}

// --- Branches -----------------------------------------------------------------------------------------------------------------

let branchesCache: Promise<BranchResponse[]> | null = null;

/** Every branch, loaded once a session. */
function loadBranches(): Promise<BranchResponse[]> {
  if (!branchesCache) {
    branchesCache = topologyService
      .getListBranches({ query: { page_size: 100 } })
      .then((page) => page.items ?? [])
      .catch((error: unknown) => {
        branchesCache = null;
        throw error;
      });
  }
  return branchesCache;
}

async function branchIdByName(name: string): Promise<number> {
  const branch = (await loadBranches()).find((item) => item.branch_name === name);
  if (branch?.branch_id == null) {
    throw new AdminFieldError({ unit: 'Chọn một chi nhánh trong danh sách.' });
  }
  return branch.branch_id;
}

/** The choices of the account form: the active branches, and the staff roles (every role but `benh_nhan`). */
export async function getAccountFormOptions(): Promise<{ units: string[]; roles: string[] }> {
  forgetRoles();
  branchesCache = null;
  const [branches, roles] = await Promise.all([loadBranches(), loadRoles()]);
  return {
    units: branches.filter((item) => item.is_active !== false && item.branch_name).map((item) => item.branch_name ?? ''),
    roles: roles.filter((item) => item.role_name !== 'benh_nhan').map((item) => item.display_name || item.role_name || ''),
  };
}

async function roleIdByLabel(label: string): Promise<number> {
  const role = (await loadRoles()).find((item) => (item.display_name || item.role_name) === label);
  if (role?.role_id == null) {
    throw new AdminFieldError({ role: 'Chọn một vai trò trong danh sách.' });
  }
  return role.role_id;
}

// --- A3 list ------------------------------------------------------------------------------------------------------------------

function toAccount(dto: AdminUserResponse, unit: string, label: string): DoctorAccount {
  const name = dto.full_name ?? '';
  return {
    id: String(dto.user_id ?? ''),
    username: dto.username ?? '',
    name,
    initials: initialsOf(name),
    unit,
    roleLabel: label,
    status: dto.is_active === false ? 'locked' : 'active',
  };
}

/** `filter.query` is sent as `keyword`, `filter.status` as `is_active`; the unit is filtered on the phone. */
export async function listDoctors(filter: DoctorFilter): Promise<{ items: DoctorAccount[]; pendingCount: number }> {
  const roleId = await roleIdByName('bac_si');
  const keyword = filter.query.trim();
  const page = await adminService.listUsers({
    query: {
      role_id: roleId,
      keyword: keyword === '' ? undefined : keyword,
      is_active: filter.status === null ? undefined : filter.status === 'active',
      page_size: 100,
    },
  });

  // The branch is only a grey line: when the staff list fails, the doctors still show, with "—".
  const branchOf = new Map<number, string>();
  try {
    const staff = await adminService.listStaff({ query: { page_size: 100 } });
    for (const item of staff.items ?? []) {
      if (item.person_id != null) {
        branchOf.set(item.person_id, item.branch_name ?? '');
      }
    }
  } catch {
    // Keep the empty map.
  }

  const label = await roleLabel('bac_si');
  const items = (page.items ?? [])
    .map((user) => toAccount(user, (user.person_id != null && branchOf.get(user.person_id)) || '—', label))
    .filter((account) => filter.unit === null || account.unit === filter.unit);
  // The backend has no accounts waiting for approval.
  return { items, pendingCount: 0 };
}

// --- A3 detail ----------------------------------------------------------------------------------------------------------------

type AccountSnapshot = { user: AdminUserDetailsResponse; personId: number; branchName: string; roleLabel: string };

async function loadAccount(id: string): Promise<AccountSnapshot> {
  const user = await adminService.getUser({ params: { user_id: Number(id) } });
  const personId = user.person_id;
  if (personId == null) {
    throw new ApiError('Tài khoản không gắn với người nào.', 404);
  }
  let branchName = '';
  try {
    branchName = (await adminService.getStaff({ params: { person_id: personId } })).branch_name ?? '';
  } catch (error) {
    // Not found: this person is not a staff member (e.g. an admin made without one). Any other error is real.
    if (!isApiError(error, ResponseCode.RESOURCE_NOT_FOUND)) {
      throw error;
    }
  }
  return { user, personId, branchName, roleLabel: await roleLabel(user.role_name) };
}

/** BE has no specialty, e-mail, last sign-in, creator, 2FA or activity count: those lines stay undefined and are hidden. */
export async function getDoctorDetail(id: string): Promise<DoctorDetail> {
  const { user, branchName, roleLabel: label } = await loadAccount(id);
  return {
    ...toAccount(user, branchName || '—', label),
    phoneMasked: maskPhone(user.phone_number),
  };
}

function requireReason(reason: string): void {
  if (reason.trim() === '') {
    throw new ApiError('Cần nhập lý do.', 400);
  }
}

/** Locks (`active: false`) or unlocks the account. The reason is checked here; the backend does not store it. */
export async function setAccountActive(id: string, active: boolean, reason: string): Promise<void> {
  requireReason(reason);
  await adminService.updateUser({ params: { user_id: Number(id) }, body: { is_active: active } });
}

// --- A3 edit ------------------------------------------------------------------------------------------------------------------

export async function getDoctorDraft(id: string): Promise<DoctorDraft> {
  const { user, branchName, roleLabel: label } = await loadAccount(id);
  return {
    fullName: user.full_name ?? '',
    username: user.username ?? '',
    unit: branchName,
    specialty: '',
    email: '',
    phone: user.phone_number ?? '',
    role: label,
  };
}

const PHONE_TAKEN = { field: 'phone', message: 'Số điện thoại này đã có tài khoản khác dùng.' };
const USERNAME_TAKEN = { field: 'username', message: 'Tên đăng nhập đã có người dùng hoặc không hợp lệ.' };

/**
 * Saves only what changed, in the order person -> user -> staff -> role. The backend has no transaction: a failed step stops
 * the save, the steps before it stay saved, and the message says which parts were not saved.
 */
export async function updateDoctor(id: string, draft: DoctorDraft): Promise<void> {
  const before = await loadAccount(id);
  const fullName = draft.fullName.trim();
  const phone = draft.phone.replace(/\s/g, '');
  const username = draft.username.trim();

  const steps: { label: string; run: () => Promise<unknown> }[] = [];
  if (fullName !== (before.user.full_name ?? '') || phone !== (before.user.phone_number ?? '')) {
    steps.push({
      label: 'họ tên, SĐT',
      run: () =>
        translateErrors(
          adminService.updatePerson({ params: { person_id: before.personId }, body: { full_name: fullName, phone_number: phone } }),
          { USER_PHONE_ALREADY_EXISTS: PHONE_TAKEN },
        ),
    });
  }
  if (username !== (before.user.username ?? '')) {
    steps.push({
      label: 'tên đăng nhập',
      run: () =>
        translateErrors(adminService.updateUser({ params: { user_id: Number(id) }, body: { username } }), {
          // A username in use is an invalid value (1001) here, not a conflict; the body holds nothing else.
          [ResponseCode.INVALID_REQUEST]: USERNAME_TAKEN,
        }),
    });
  }
  if (draft.unit !== before.branchName && draft.unit !== '') {
    steps.push({
      label: 'chi nhánh',
      run: async () =>
        adminService.updateStaff({ params: { person_id: before.personId }, body: { branch_id: await branchIdByName(draft.unit) } }),
    });
  }
  if (draft.role !== before.roleLabel && draft.role !== '') {
    steps.push({
      label: 'vai trò',
      run: async () =>
        adminService.assignUserRole({ params: { user_id: Number(id) }, body: { role_id: await roleIdByLabel(draft.role) } }),
    });
  }

  for (let index = 0; index < steps.length; index += 1) {
    try {
      await steps[index].run();
    } catch (error) {
      const done = steps.slice(0, index).map((step) => step.label);
      const left = steps.slice(index).map((step) => step.label);
      const note = `${done.length > 0 ? `Đã lưu ${done.join(', ')}. ` : ''}Chưa lưu ${left.join(', ')}.`;
      if (error instanceof AdminFieldError) {
        throw new AdminFieldError(error.fields, `${error.message} ${note}`, error.errorKey);
      }
      const message = error instanceof Error ? error.message : 'Không lưu được.';
      throw new ApiError(`${message} ${note}`, error instanceof ApiError ? error.status : undefined);
    }
  }
}

// --- Create a staff account (task 2.4) ----------------------------------------------------------------------------------------

/** The steps already done, kept by the screen between "Thử lại" presses so a retry never creates the person twice. */
export type CreateProgress = { personId?: number; staffDone?: boolean };

/** A step failed after earlier steps were saved. `progress` says what to skip on the next try. */
export class PartialCreateError extends ApiError {
  readonly progress: CreateProgress;
  readonly fields: Record<string, string>;

  constructor(cause: unknown, progress: CreateProgress) {
    const message = cause instanceof Error ? cause.message : 'Không tạo được tài khoản.';
    super(message, cause instanceof ApiError ? cause.status : undefined, cause instanceof ApiError ? cause.code : undefined);
    this.name = 'PartialCreateError';
    this.progress = progress;
    this.fields = cause instanceof AdminFieldError ? cause.fields : {};
  }
}

const PASSWORD_SETS = ['ABCDEFGHJKLMNPQRSTUVWXYZ', 'abcdefghijkmnopqrstuvwxyz', '23456789', '!@#$%&*?'];

function randomIndex(max: number): number {
  // `Math.random` is enough for a temporary password that the doctor changes at the first sign-in.
  return Math.floor(Math.random() * max);
}

/** 12 characters with an upper case letter, a lower case letter, a digit and a symbol; look-alike characters left out. */
export function generateTemporaryPassword(): string {
  const all = PASSWORD_SETS.join('');
  const chars = PASSWORD_SETS.map((set) => set[randomIndex(set.length)]);
  while (chars.length < 12) {
    chars.push(all[randomIndex(all.length)]);
  }
  for (let index = chars.length - 1; index > 0; index -= 1) {
    const other = randomIndex(index + 1);
    [chars[index], chars[other]] = [chars[other], chars[index]];
  }
  return chars.join('');
}

/** Throws a phone field error when another person already has this phone (the backend does not check it, BE-16). */
async function ensurePhoneFree(phone: string): Promise<void> {
  const page = await adminService.listPersons({ query: { keyword: phone, page_size: 5 } });
  const owner = (page.items ?? []).find((person) => person.phone_number === phone);
  if (owner) {
    throw new AdminFieldError({ phone: `Số điện thoại này đã thuộc về ${owner.full_name ?? 'một người khác'}.` });
  }
}

/**
 * Person -> staff -> user, without a transaction. On a failure the error is a `PartialCreateError` carrying the progress; the
 * screen passes it back on "Thử lại" and the steps already done are skipped.
 */
export async function createStaffAccount(
  draft: DoctorDraft,
  password: string,
  progress: CreateProgress,
): Promise<{ account: DoctorAccount; progress: CreateProgress }> {
  const current: CreateProgress = { ...progress };
  const fullName = draft.fullName.trim();
  const phone = draft.phone.replace(/\s/g, '');
  const username = draft.username.trim();

  try {
    // Both are checked before anything is written, so a wrong choice does not leave a person behind.
    const branchId = await branchIdByName(draft.unit);
    const roleId = await roleIdByLabel(draft.role);

    if (current.personId === undefined) {
      await ensurePhoneFree(phone);
      const person = await translateErrors(
        adminService.createPerson({ body: { full_name: fullName, phone_number: phone } }),
        { USER_PHONE_ALREADY_EXISTS: PHONE_TAKEN },
      );
      if (person.person_id == null) {
        throw new ApiError('Máy chủ không trả mã người vừa tạo.', 500);
      }
      current.personId = person.person_id;
    }

    if (!current.staffDone) {
      await translateErrors(adminService.createStaff({ body: { person_id: current.personId, branch_id: branchId } }), {
        PERSON_ALREADY_REGISTERED_AS_EMPLOYEE: 'Người này đã là nhân viên.',
      });
      current.staffDone = true;
    }

    const user = await translateErrors(
      adminService.createUser({ body: { person_id: current.personId, role_id: roleId, username, password, is_active: true } }),
      {
        // A username in use is an invalid value (1001) here, not a conflict; the form has checked the other fields.
        [ResponseCode.INVALID_REQUEST]: USERNAME_TAKEN,
        PERSON_ALREADY_HAS_USER_ACCOUNT: 'Người này đã có tài khoản.',
      },
    );

    return {
      account: {
        id: String(user.user_id ?? ''),
        username: user.username ?? username,
        name: fullName,
        initials: initialsOf(fullName),
        unit: draft.unit,
        roleLabel: draft.role,
        status: 'active',
      },
      progress: current,
    };
  } catch (error) {
    throw new PartialCreateError(error, current);
  }
}
