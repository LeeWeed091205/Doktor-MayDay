import { adminRequest } from '@/admin/api/scenario';

// ASSUMPTION: the backend has not published a contract (B2), so this is a mock. The values are the example data of AD-70
// in the design; they are fictional. The profile is read-only: the unit and who granted the account come from the
// directory, not from the admin.

export type AdminProfile = {
  name: string;
  roleLabel: string;
  username: string;
  unit: string;
  grantedBy: string;
  deviceCount: number;
  twoFactorMethod: string;
  actionsToday: number;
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

/** The signed-in admin's profile. The `empty` scenario returns the same data: a profile has no empty state. */
export function getAdminProfile(): Promise<AdminProfile> {
  return adminRequest(profileData, profileData);
}
