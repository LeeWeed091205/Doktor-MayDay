import type { MedicineResponse, TestTypeResponse } from '@/shared/api/generated/schema';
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

/** One line of the "Danh mục" screen: a title, a subtitle for the list and the labelled facts shown when the row opens. */
export type CatalogEntry = {
  id: string;
  title: string;
  subtitle: string;
  facts: { label: string; value: string }[];
};

export type CatalogKind = 'medicines' | 'test-types' | 'wheal';

const fact = (label: string, value: string | number | null | undefined) => ({
  label,
  value: value == null || value === '' ? '—' : String(value),
});

function medicineEntry(item: MedicineResponse): CatalogEntry {
  return {
    id: String(item.medicine_id ?? ''),
    title: item.medicine_name ?? '',
    subtitle: item.active_ingredient ?? '',
    facts: [fact('Hoạt chất', item.active_ingredient), fact('Nhóm điều trị', item.treatment_group)],
  };
}

function testTypeEntry(item: TestTypeResponse): CatalogEntry {
  return {
    id: String(item.test_type_id ?? ''),
    title: item.test_type_name ?? '',
    subtitle: item.procedure_method ?? '',
    // The backend does not say the unit of `standard_duration`, so the number is shown as it is.
    facts: [fact('Quy trình', item.procedure_method), fact('Thời lượng chuẩn', item.standard_duration)],
  };
}

/** The catalogue of one kind for the "Danh mục" screen: MEDICINE_LIST, TEST_TYPE_LIST or WHEAL_LIST. */
export async function listCatalog(kind: CatalogKind): Promise<CatalogEntry[]> {
  if (kind === 'medicines') {
    return ((await catalogsService.getMedicines()) ?? []).filter((item) => item.medicine_id != null).map(medicineEntry);
  }
  if (kind === 'test-types') {
    return ((await catalogsService.getTestTypes()) ?? []).filter((item) => item.test_type_id != null).map(testTypeEntry);
  }
  return ((await catalogsService.getWhealCharacteristics()) ?? [])
    .filter((item) => item.wheal_characteristic_id != null)
    .map((item) => ({
      id: String(item.wheal_characteristic_id),
      title: item.characteristic_name ?? '',
      subtitle: item.description ?? '',
      facts: [fact('Mô tả', item.description)],
    }));
}

/** The row opened on "Danh mục": MEDICINE_GET or TEST_TYPE_GET read afresh. Wheal characteristics have no GET by id. */
export async function getCatalogEntry(kind: CatalogKind, id: string): Promise<CatalogEntry | undefined> {
  if (kind === 'medicines') {
    return medicineEntry(await catalogsService.getMedicine({ params: { medicine_id: id } }));
  }
  if (kind === 'test-types') {
    return testTypeEntry(await catalogsService.getTestType({ params: { test_type_id: Number(id) } }));
  }
  return undefined;
}
