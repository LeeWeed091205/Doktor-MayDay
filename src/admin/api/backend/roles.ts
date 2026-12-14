import { AdminFieldError, translateErrors } from '@/admin/api/backend/errors';
import type { RoleItem, RolePermissionGroup, RolePermissions } from '@/admin/api/users';
import { ApiError } from '@/shared/api/client';
import type { RoleResponse } from '@/shared/api/generated/schema';
import * as adminService from '@/shared/api/services/admin';
import * as rbacService from '@/shared/api/services/rbac';
import type { AntIconName } from '@/shared/components/icons/ant-icon-paths';

// A6 "Vai trò" and A7 "Quyền của vai trò" on the backend (task 2.1), plus the role look-up that accounts (2.2, 2.4) need.

/** The four roles the app signs in with: their `role_name` decides which app opens, so they cannot be deleted (task 5.3). */
export const BUILT_IN_ROLE_NAMES = ['admin', 'bac_si', 'dieu_duong', 'benh_nhan'] as const;

const ROLE_ICON: Record<string, AntIconName> = {
  admin: 'SafetyCertificateOutlined',
  bac_si: 'MedicineBoxOutlined',
  benh_nhan: 'UserOutlined',
};

// Known permission groups get a Vietnamese label; another group shows its code with spaces.
const GROUP_LABEL: Record<string, string> = {
  USER_MANAGEMENT: 'Quản lý người dùng',
  CLINICAL: 'Lâm sàng',
};

export function permissionGroupLabel(group: string): string {
  return GROUP_LABEL[group] ?? (group.replace(/_/g, ' ').trim() || 'Khác');
}

// --- Role look-up (cached for the session) -----------------------------------------------------------------------------------

let rolesCache: Promise<RoleResponse[]> | null = null;

/** Every role of the backend. Loaded once; `forgetRoles` drops the cache after a role is added, renamed or deleted. */
export function loadRoles(): Promise<RoleResponse[]> {
  if (!rolesCache) {
    rolesCache = rbacService
      .listRoles({ query: { page_size: 100 } })
      .then((page) => page.items ?? [])
      .catch((error: unknown) => {
        rolesCache = null;
        throw error;
      });
  }
  return rolesCache;
}

export function forgetRoles(): void {
  rolesCache = null;
}

/** `bac_si` -> its `role_id`. Never a hard-coded number: ids differ between databases. */
export async function roleIdByName(roleName: string): Promise<number> {
  const role = (await loadRoles()).find((item) => item.role_name === roleName);
  if (role?.role_id == null) {
    throw new ApiError(`Không tìm thấy vai trò "${roleName}" trên máy chủ.`, 404);
  }
  return role.role_id;
}

// --- A6 list ----------------------------------------------------------------------------------------------------------------

function toRoleItem(dto: RoleResponse, memberCount: number): RoleItem {
  const roleName = dto.role_name ?? '';
  const description = (dto.role_description ?? '').trim();
  return {
    id: String(dto.role_id ?? ''),
    name: dto.display_name || roleName,
    description: description === '' ? `${memberCount} người` : `${memberCount} người · ${description}`,
    icon: ROLE_ICON[roleName] ?? 'TeamOutlined',
    memberCount,
    roleName,
    roleDescription: description,
    builtIn: (BUILT_IN_ROLE_NAMES as readonly string[]).includes(roleName),
  };
}

async function countMembers(roleId: number): Promise<number> {
  const page = await adminService.listUsers({ query: { role_id: roleId, page_size: 1 } });
  return page.total_items ?? 0;
}

export async function listRoles(): Promise<RoleItem[]> {
  forgetRoles();
  const roles = await loadRoles();
  const counts = await Promise.all(roles.map((role) => (role.role_id == null ? 0 : countMembers(role.role_id))));
  return roles.map((role, index) => toRoleItem(role, counts[index]));
}

// --- A7 permissions of one role ---------------------------------------------------------------------------------------------

export async function getRolePermissions(roleId: string): Promise<RolePermissions> {
  const id = Number(roleId);
  const [role, all, granted, memberCount] = await Promise.all([
    rbacService.getRoleDetail({ params: { role_id: id } }),
    rbacService.listPermissions({ query: { page_size: 100 } }),
    rbacService.getRolePermissions({ params: { role_id: id } }),
    countMembers(id),
  ]);
  const grantedIds = new Set((granted.permissions ?? []).map((item) => item.permission_id));

  const groups = new Map<string, RolePermissionGroup>();
  for (const permission of all.items ?? []) {
    const key = permission.permission_group || 'Khac';
    let group = groups.get(key);
    if (!group) {
      group = { key, label: permissionGroupLabel(key), items: [] };
      groups.set(key, group);
    }
    group.items.push({
      id: String(permission.permission_id ?? ''),
      label: permission.description || permission.permission_name || '',
      description: permission.description ? (permission.permission_name ?? '') : '',
      granted: grantedIds.has(permission.permission_id),
    });
  }

  return {
    role: toRoleItem(role, memberCount),
    groups: [...groups.values()].sort((a, b) => a.label.localeCompare(b.label)),
  };
}

/** Sends the whole set of ticked permissions; the backend replaces the role's set with it. */
export async function saveRolePermissions(roleId: string, permissionIds: string[], reason: string): Promise<{ affectedMembers: number }> {
  if (reason.trim() === '') {
    throw new ApiError('Cần nhập lý do.', 400);
  }
  const id = Number(roleId);
  await rbacService.setRolePermissions({ params: { role_id: id }, body: { permission_ids: permissionIds.map(Number) } });
  return { affectedMembers: await countMembers(id) };
}

// --- A6 add, edit, delete a role (task 5.3) ---------------------------------------------------------------------------------

/** Form values: `code` is `role_name` (no marks, e.g. `ky_thuat_vien`), `name` is `display_name`. */
export function roleFormValues(role?: RoleItem): Record<string, string> {
  return { code: role?.roleName ?? '', name: role?.name ?? '', description: role?.roleDescription ?? '' };
}

const ROLE_CODE = /^[a-z][a-z0-9_]{1,49}$/;

/** Creates the role when `roleId` is undefined, else updates it. The code of a built-in role is never sent. */
export async function saveRole(values: Record<string, string>, roleId?: string, builtIn = false): Promise<void> {
  const fields: Record<string, string> = {};
  const code = (values.code ?? '').trim();
  const name = (values.name ?? '').trim();
  if (!builtIn && !ROLE_CODE.test(code)) {
    fields.code = 'Mã gồm chữ thường không dấu, số và "_", bắt đầu bằng chữ, 2–50 ký tự. Ví dụ ky_thuat_vien.';
  }
  if (name === '') {
    fields.name = 'Nhập tên hiển thị.';
  } else if (name.length > 100) {
    fields.name = 'Tên hiển thị tối đa 100 ký tự.';
  }
  if (Object.keys(fields).length > 0) {
    throw new AdminFieldError(fields);
  }

  const description = (values.description ?? '').trim();
  const messages = { ROLE_ALREADY_EXISTS: { field: 'code', message: 'Mã vai trò này đã có.' } };
  if (roleId === undefined) {
    await translateErrors(
      rbacService.createRole({ body: { role_name: code, display_name: name, role_description: description || undefined } }),
      messages,
    );
  } else {
    await translateErrors(
      rbacService.updateRole({
        params: { role_id: Number(roleId) },
        body: { role_name: builtIn ? undefined : code, display_name: name, role_description: description },
      }),
      messages,
    );
  }
  forgetRoles();
}

export async function deleteRole(roleId: string): Promise<void> {
  await translateErrors(rbacService.deleteRole({ params: { role_id: Number(roleId) } }), {
    ROLE_IN_USE: 'Vai trò đang có tài khoản dùng. Đổi vai trò của các tài khoản đó trước khi xoá.',
  });
  forgetRoles();
}

// --- A10 permissions: only the group and the description change (task 5.3) --------------------------------------------------

export type PermissionRow = { id: string; code: string; group: string; groupLabel: string; description: string };

export async function listPermissionRows(): Promise<PermissionRow[]> {
  const page = await rbacService.listPermissions({ query: { page_size: 100 } });
  return (page.items ?? [])
    .map((item) => {
      const group = item.permission_group ?? '';
      return {
        id: String(item.permission_id ?? ''),
        code: item.permission_name ?? '',
        group,
        groupLabel: permissionGroupLabel(group),
        description: item.description ?? '',
      };
    })
    .sort((a, b) => a.groupLabel.localeCompare(b.groupLabel) || a.code.localeCompare(b.code));
}

export async function updatePermission(permissionId: string, values: Record<string, string>): Promise<void> {
  const group = (values.group ?? '').trim();
  if (group.length > 100) {
    throw new AdminFieldError({ group: 'Nhóm tối đa 100 ký tự.' });
  }
  await rbacService.updatePermission({
    params: { permission_id: Number(permissionId) },
    body: { permission_group: group || undefined, description: (values.description ?? '').trim() },
  });
}
