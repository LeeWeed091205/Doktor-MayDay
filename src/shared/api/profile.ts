import type {
  BranchResponse,
  PatientProfileResponse,
  PersonProfileResponse,
  UpdateEmployeeProfileRequest,
  UpdatePatientProfileRequest,
  UpdatePersonProfileRequest,
} from '@/shared/api/generated/schema';
import * as profileService from '@/shared/api/services/profile';
import * as topologyService from '@/shared/api/services/topology';
import { OCCUPATIONS } from '@/shared/constants/occupations';

/**
 * The person, patient and employee records linked to the signed-in account (PROFILE_PERSON_GET/PUT, PROFILE_PATIENT_GET/PUT,
 * PROFILE_EMPLOYEE_GET/PUT), for the profile screens every role shares. The backend answers 404 for the record the account
 * does not have (an admin has no patient record, a patient has no employee record).
 */

/** `date_of_birth` is the birth year only (e.g. 1990); saving takes a full date (`YYYY-MM-DD`). */
export type PersonProfile = PersonProfileResponse;
export type PatientProfileRecord = PatientProfileResponse & { person_id: number };
export type EmployeeProfileRecord = { person_id: number; branch_id: number | null };

export type UpdatePersonProfile = UpdatePersonProfileRequest;
export type UpdatePatientProfile = UpdatePatientProfileRequest;
export type UpdateEmployeeProfile = UpdateEmployeeProfileRequest;

export type Branch = { branch_id: number; branch_name: string; address: string };

function toBranch(dto: BranchResponse): Branch {
  return { branch_id: dto.branch_id ?? 0, branch_name: dto.branch_name ?? '', address: dto.address ?? '' };
}

/** TOPOLOGY_GET_BRANCH: the branch an employee is assigned to. */
export async function getBranch(branchId: number): Promise<Branch> {
  return toBranch(await topologyService.getBranch({ params: { branch_id: branchId } }));
}

/**
 * TOPOLOGY_LIST_BRANCHES: active branches whose name matches. The local backend answers 500 when `keyword` is missing or
 * empty (SQL error `lower(bytea)`, seen 2026-12-13), so callers always send a non-empty keyword.
 */
export async function searchBranches(keyword: string): Promise<Branch[]> {
  const page = await topologyService.getListBranches({ query: { keyword, is_active: true, page: 1, page_size: 20 } });
  return (page?.items ?? []).map(toBranch);
}

/** The values the backend accepts (CHECK constraints and request validation) and the words shown for them. */
export const GENDER_OPTIONS = [
  { value: 'Nam', label: 'Nam' },
  { value: 'Nu', label: 'Nữ' },
] as const;

export const OCCUPATION_OPTIONS = OCCUPATIONS;

export function labelOf(options: readonly { value: string; label: string }[], value: string | null | undefined): string {
  return options.find((option) => option.value === value)?.label ?? value ?? '—';
}

export function valueOf(options: readonly { value: string; label: string }[], label: string): string {
  return options.find((option) => option.label === label)?.value ?? label;
}

export function getPersonProfile(): Promise<PersonProfile> {
  return profileService.getPersonProfile();
}

/** `person_id` comes back in the update, which requires it. */
export async function getPatientProfileRecord(): Promise<PatientProfileRecord> {
  const dto = await profileService.getPatientProfile();
  return { ...dto, person_id: dto.person_id ?? 0 };
}

export async function getEmployeeProfileRecord(): Promise<EmployeeProfileRecord> {
  const dto = await profileService.getEmployeeProfile();
  return { person_id: dto.person_id ?? 0, branch_id: dto.branch_id ?? null };
}

export async function updatePersonProfile(request: UpdatePersonProfile): Promise<void> {
  await profileService.updatePersonProfile({ body: request });
}

export async function updatePatientProfileRecord(request: UpdatePatientProfile): Promise<void> {
  await profileService.updatePatientProfile({ body: request });
}

export async function updateEmployeeProfileRecord(request: UpdateEmployeeProfile): Promise<void> {
  await profileService.updateEmployeeProfile({ body: request });
}
