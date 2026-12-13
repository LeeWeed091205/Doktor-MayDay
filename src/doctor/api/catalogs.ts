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

export type CatalogOption = { id: string; name: string };

/** D6f (task 3.7): the stimulation test types (TEST_TYPE_LIST). */
export async function listTestTypes(): Promise<CatalogOption[]> {
  const list = await catalogsService.getTestTypes();
  return (list ?? [])
    .filter((item) => item.test_type_id != null)
    .map((item) => ({ id: String(item.test_type_id), name: item.test_type_name ?? '' }));
}

/**
 * D6g (task 3.7): the medicines of the catalogue (MEDICINE_LIST), named with their active ingredient. The seed has none
 * until an admin adds them (task 5.4); a prescription can still name a medicine by hand.
 */
export async function listMedicines(): Promise<CatalogOption[]> {
  const list = await catalogsService.getMedicines();
  return (list ?? [])
    .filter((item) => item.medicine_id != null)
    .map((item) => ({
      id: String(item.medicine_id),
      name: [item.medicine_name, item.active_ingredient ? `(${item.active_ingredient})` : ''].filter(Boolean).join(' '),
    }));
}
