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
  return { name: 'Trần Thu Hà', roleLabel: 'Quản trị hệ thống', username: 'tran.thu.ha', unit: '' };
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
