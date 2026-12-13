import * as catalogsService from '@/shared/api/services/catalogs';
import * as profileService from '@/shared/api/services/profile';
import * as topologyService from '@/shared/api/services/topology';

// Lists the exam screens pick from (clinics, and with tasks 3.6 and 3.7 wheal characteristics, test types, medicines).
// Backend only, like exams.ts.

export type ClinicOption = { id: string; name: string };

/**
 * The clinics of the signed-in doctor's branch: `/profile/employee` gives the branch, then its clinics. Empty when the doctor
 * has no branch or the branch has no clinic yet (an admin adds them on "Chi nhánh & phòng khám", task 5.1).
 */
export async function listMyClinics(): Promise<ClinicOption[]> {
  const profile = await profileService.getEmployeeProfile();
  if (profile.branch_id == null) {
    return [];
  }
  const clinics = await topologyService.listClinics({ params: { branch_id: profile.branch_id } });
  return (clinics ?? [])
    .filter((clinic) => clinic.clinic_id != null)
    .map((clinic) => ({ id: String(clinic.clinic_id), name: clinic.clinic_name ?? '' }));
}

export type WhealCharacteristic = { id: string; name: string; description: string };

/** D6c (task 3.6): the wheal characteristics a MAN lesion detail picks from (WHEAL_LIST). */
export async function listWhealCharacteristics(): Promise<WhealCharacteristic[]> {
  const list = await catalogsService.getWhealCharacteristics();
  return (list ?? [])
    .filter((item) => item.wheal_characteristic_id != null)
    .map((item) => ({
      id: String(item.wheal_characteristic_id),
      name: item.characteristic_name ?? '',
      description: item.description ?? '',
    }));
}
