import { adminRequest } from '@/admin/api/scenario';
import { isRealApiEnabled } from '@/shared/api/http';
import { getPersonProfile } from '@/shared/api/profile';

// The backend is the source of truth (CLAUDE.md): it only knows the name and the phone number of an account, so that is all
// AD-70 shows. The unit, who granted the account, devices, 2FA and the action count were removed because it has no API for them.

export type AdminProfile = {
  name: string;
  roleLabel: string;
  username: string;
};

function profileData(): AdminProfile {
  return { name: 'Trần Thu Hà', roleLabel: 'Quản trị hệ thống', username: 'tran.thu.ha' };
}

/** The signed-in admin's profile. The `empty` scenario returns the same data: a profile has no empty state. */
export async function getAdminProfile(): Promise<AdminProfile> {
  if (isRealApiEnabled()) {
    // GET /profile/person: the name and the phone number (the sign-in name).
    const person = await getPersonProfile();
    return { name: person.full_name, username: person.phone_number ?? '—', roleLabel: 'Quản trị hệ thống' };
  }
  return adminRequest(profileData, profileData);
}
