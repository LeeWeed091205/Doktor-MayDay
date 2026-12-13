import { adminRequest } from '@/admin/api/scenario';
import { getApiBaseUrl } from '@/shared/api/client';
import { getCurrentSession } from '@/shared/auth/session';
import { getStaffProfile } from '@/shared/auth/staff-profile';

// The profile comes from the backend once EXPO_PUBLIC_API_URL is set; without it, the example data of AD-70 in the design
// (fictional). The profile is read-only: the unit and who granted the account come from the directory, not from the
// admin. The devices (AD-04) and the security summary (AD-05) have no backend API (BE-9), so they stay mock.

export type AdminProfile = {
  name: string;
  roleLabel: string;
  /** '' for a session saved before the username was kept: the row is hidden. */
  username: string;
  /** The backend has no department (BE-6), so with the backend this is the name of the admin's branch. */
  unit: string;
  /** The fields below are absent with the backend, which has none of them: the screen hides their rows and hints. */
  grantedBy?: string;
  deviceCount?: number;
  twoFactorMethod?: string;
  actionsToday?: number;
};

function profileData(): AdminProfile {
  return {
    name: 'Trần Thu Hà',
    roleLabel: 'Quản trị hệ thống · Phòng CNTT',
    username: 'tran.thu.ha',
    unit: 'Phòng CNTT',
    grantedBy: 'Giám đốc CNTT',
    deviceCount: 3,
    twoFactorMethod: 'Ứng dụng xác thực',
    actionsToday: 42,
  };
}

/**
 * The signed-in admin's profile (PROFILE_PERSON_GET, PROFILE_EMPLOYEE_GET, TOPOLOGY_GET_BRANCH). Mock: the `empty` scenario
 * returns the same data, as a profile has no empty state.
 */
export async function getAdminProfile(): Promise<AdminProfile> {
  if (!getApiBaseUrl()) {
    return adminRequest(profileData, profileData);
  }
  const { person, branchName } = await getStaffProfile();
  return {
    name: person.full_name ?? '',
    roleLabel: 'Quản trị viên',
    username: getCurrentSession()?.username ?? '',
    unit: branchName,
  };
}

// --- AD-04 "Phiên & thiết bị" and AD-05 "Bảo mật & 2FA" -------------------------------------------------------------------
// ASSUMPTION [Inference]: the design file lists these two screens in its index but no cell draws them, so the data below is
// invented to fit the AD-70 hints ("3 thiết bị", "Ứng dụng xác thực"). Both screens are read-only: the design shows no sign-out
// or reset action. Needs designer sign-off.

export type AdminDevice = {
  id: string;
  name: string;
  place: string;
  /** "Đang dùng" for the device that runs this app, else when the device was last active. */
  lastActive: string;
  current: boolean;
};

export type AdminSecurity = {
  method: string;
  /** Two-factor sign-in is mandatory for admin accounts (AD-01: "Tài khoản quản trị bắt buộc xác thực 2 bước"). */
  required: boolean;
  lastVerified: string;
  passwordChanged: string;
};

function devicesData(): { items: AdminDevice[] } {
  return {
    items: [
      { id: 'device-pixel', name: 'Pixel 7 · Android 15', place: 'TP.HCM', lastActive: 'Đang dùng', current: true },
      { id: 'device-desktop', name: 'Máy tính · Chrome 131', place: 'Phòng CNTT', lastActive: '08:02 hôm nay', current: false },
      { id: 'device-iphone', name: 'iPhone 14 · iOS 18', place: 'TP.HCM', lastActive: '17/10/2026 21:15', current: false },
    ],
  };
}

/** The devices signed in to this admin account. */
export function listAdminDevices(): Promise<{ items: AdminDevice[] }> {
  return adminRequest(devicesData, () => ({ items: [] }));
}

function securityData(): AdminSecurity {
  return { method: 'Ứng dụng xác thực', required: true, lastVerified: '08:02 hôm nay', passwordChanged: '02/03/2026' };
}

/** How this admin account is protected. The `empty` scenario returns the same data: the summary has no empty state. */
export function getAdminSecurity(): Promise<AdminSecurity> {
  return adminRequest(securityData, securityData);
}
