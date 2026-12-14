import { apiRequest } from '@/shared/api/http';

/**
 * `/api/v1/profile/*` of the backend: the person, patient and employee records linked to the signed-in account (Swagger:
 * PROFILE_PERSON_GET/PUT, PROFILE_PATIENT_GET/PUT, PROFILE_EMPLOYEE_GET/PUT). The backend answers 404 for the record the account
 * does not have (an admin has no patient record, a patient has no employee record).
 */

export type PersonProfile = {
  person_id: number;
  full_name: string;
  /** The backend returns the birth year only (e.g. 1990) when it answers, but takes a full date (`YYYY-MM-DD`) when it saves. */
  date_of_birth: number | null;
  gender: string | null;
  phone_number: string | null;
  province_city: string | null;
  ward_commune: string | null;
  street_address: string | null;
  created_at: string;
  updated_at: string;
};

export type PatientProfileRecord = {
  person_id: number;
  occupation: string | null;
  ethnicity: string | null;
  health_insurance_number: string | null;
  health_insurance_valid_until: string | null;
  emergency_contact_name_and_address: string | null;
  emergency_contact_phone_number: string | null;
};

export type EmployeeProfileRecord = {
  person_id: number;
  branch_id: number;
};

export type UpdatePersonProfile = Partial<
  Pick<PersonProfile, 'full_name' | 'gender' | 'phone_number' | 'province_city' | 'ward_commune' | 'street_address'>
> & { date_of_birth?: string };

export type UpdatePatientProfile = Partial<Omit<PatientProfileRecord, 'person_id'>> & { person_id: number };

export type UpdateEmployeeProfile = { person_id: number; branch_id: number };

/** `GET /branches/{id}`: the branch an employee is assigned to. */
export type Branch = { branch_id: number; branch_name: string; address: string | null; phone_number: string | null; is_active: boolean };

export function getBranch(branchId: number): Promise<Branch> {
  return apiRequest<Branch>(`/branches/${branchId}`);
}

/**
 * `GET /branches?keyword=`: branches whose name matches. The local backend answers 500 when `keyword` is missing or empty
 * (SQL error `lower(bytea)`, seen 2026-12-13), so callers always send a non-empty keyword.
 */
export async function searchBranches(keyword: string): Promise<Branch[]> {
  const page = await apiRequest<{ items: Branch[] } | null>(
    `/branches?keyword=${encodeURIComponent(keyword)}&is_active=true&page=1&page_size=20`
  );
  return page?.items ?? [];
}

/** The values the backend accepts (CHECK constraints and request validation) and the words shown for them. */
export const GENDER_OPTIONS = [
  { value: 'Nam', label: 'Nam' },
  { value: 'Nu', label: 'Nữ' },
] as const;

export const OCCUPATION_OPTIONS = [
  { value: 'Cong nhan', label: 'Công nhân' },
  { value: 'Nong dan', label: 'Nông dân' },
  { value: 'Hoc sinh - Sinh vien', label: 'Học sinh - Sinh viên' },
  { value: 'Can bo cong chuc', label: 'Cán bộ công chức' },
  { value: 'Khac', label: 'Khác' },
] as const;

export function labelOf(options: readonly { value: string; label: string }[], value: string | null): string {
  return options.find((option) => option.value === value)?.label ?? value ?? '—';
}

export function valueOf(options: readonly { value: string; label: string }[], label: string): string {
  return options.find((option) => option.label === label)?.value ?? label;
}

export function getPersonProfile(): Promise<PersonProfile> {
  return apiRequest<PersonProfile>('/profile/person');
}

export function getPatientProfileRecord(): Promise<PatientProfileRecord> {
  return apiRequest<PatientProfileRecord>('/profile/patient');
}

export function getEmployeeProfileRecord(): Promise<EmployeeProfileRecord> {
  return apiRequest<EmployeeProfileRecord>('/profile/employee');
}

// No screen edits a profile yet (the design shows these fields read only); the writers are here so that wiring one is only UI work.
export function updatePersonProfile(request: UpdatePersonProfile): Promise<PersonProfile> {
  return apiRequest<PersonProfile>('/profile/person', { method: 'PUT', body: JSON.stringify(request) });
}

export function updatePatientProfileRecord(request: UpdatePatientProfile): Promise<PatientProfileRecord> {
  return apiRequest<PatientProfileRecord>('/profile/patient', { method: 'PUT', body: JSON.stringify(request) });
}

export function updateEmployeeProfileRecord(request: UpdateEmployeeProfile): Promise<EmployeeProfileRecord> {
  return apiRequest<EmployeeProfileRecord>('/profile/employee', { method: 'PUT', body: JSON.stringify(request) });
}

/** "0912 ••• 678": first four and last three digits stay visible. */
export function maskPhone(phone: string | null): string {
  if (!phone || phone.length < 8) {
    return phone ?? '—';
  }
  return `${phone.slice(0, 4)} ••• ${phone.slice(-3)}`;
}

export function joinAddress(person: PersonProfile): string {
  const parts = [person.street_address, person.ward_commune, person.province_city].filter(
    (part): part is string => Boolean(part && part.trim())
  );
  return parts.length > 0 ? parts.join(', ') : '—';
}
