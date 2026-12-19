import { AdminFieldError, translateErrors } from '@/admin/api/backend/errors';
import type { AdminPersonSummaryResponse, AdminStaffResponse, BranchResponse } from '@/shared/api/generated/schema';
import * as adminService from '@/shared/api/services/admin';
import * as topologyService from '@/shared/api/services/topology';

// Task 5.2: A2 "Người", A5 "Nhân viên" and the add / edit form of A4 "Bệnh nhân". Backend only. A person is the base row;
// a staff member and a patient are extra rows on a person, found here by the person's phone number.

export type PersonRow = { id: string; title: string; subtitle: string; initials: string; values: Record<string, string> };

export const GENDER_NONE = 'Chưa rõ';
export const GENDER_OPTIONS: readonly string[] = [GENDER_NONE, 'Nam', 'Nữ'];

/** "Nu" -> "Nữ". */
function genderLabel(value: string | null | undefined): string {
  if (value === 'Nam') {
    return 'Nam';
  }
  return value === 'Nu' ? 'Nữ' : GENDER_NONE;
}

function genderValue(label: string | undefined): string | undefined {
  if (label === 'Nam') {
    return 'Nam';
  }
  return label === 'Nữ' ? 'Nu' : undefined;
}

function initialsOf(fullName: string): string {
  const words = fullName.trim().split(/\s+/).filter((word) => word !== '');
  const first = words[0]?.charAt(0) ?? '';
  const last = words.length > 1 ? words[words.length - 1].charAt(0) : '';
  return `${first}${last}`.toUpperCase();
}

function text(values: Record<string, string>, key: string): string {
  return (values[key] ?? '').trim();
}

function optional(values: Record<string, string>, key: string): string | undefined {
  const value = text(values, key);
  return value === '' ? undefined : value;
}

const PHONE = /^\d{10}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

function checkPhone(value: string, key: string, fields: Record<string, string>, required = true): void {
  if (value === '' ? required : !PHONE.test(value)) {
    fields[key] = 'Số điện thoại gồm đúng 10 chữ số.';
  }
}

function checkDate(value: string, key: string, fields: Record<string, string>): void {
  if (value !== '' && (!DATE.test(value) || Number.isNaN(Date.parse(value)))) {
    fields[key] = 'Ngày theo dạng YYYY-MM-DD, ví dụ 1990-05-21.';
  }
}

function throwIfAny(fields: Record<string, string>): void {
  if (Object.keys(fields).length > 0) {
    throw new AdminFieldError(fields);
  }
}

/** The person whose phone is exactly `phone`, or `undefined`. The keyword search also matches names, so it is filtered. */
async function findPersonByPhone(phone: string): Promise<AdminPersonSummaryResponse | undefined> {
  const page = await adminService.listPersons({ query: { keyword: phone, page_size: 5 } });
  return (page.items ?? []).find((person) => person.phone_number === phone);
}

async function requirePersonByPhone(phone: string): Promise<number> {
  const person = await findPersonByPhone(phone);
  if (person?.person_id == null) {
    throw new AdminFieldError({ phone: 'Chưa có Người nào với số điện thoại này. Tạo ở màn Người trước.' });
  }
  return person.person_id;
}

// --- A2 Người -----------------------------------------------------------------------------------------------------------------

export function emptyPersonValues(): Record<string, string> {
  return { name: '', phone: '', citizenId: '', birthDate: '', gender: GENDER_NONE, province: '', ward: '', street: '' };
}

function personRow(dto: AdminPersonSummaryResponse): PersonRow {
  const name = dto.full_name ?? '';
  const year = dto.date_of_birth == null ? '' : `sinh ${dto.date_of_birth}`;
  return {
    id: String(dto.person_id ?? ''),
    title: name,
    subtitle: [dto.phone_number ?? '', year, dto.gender ? genderLabel(dto.gender) : ''].filter((part) => part !== '').join(' · '),
    initials: initialsOf(name),
    values: {
      name,
      phone: dto.phone_number ?? '',
      citizenId: '',
      // The backend returns the birth year only; a blank date is not sent, so the saved date stays.
      birthDate: '',
      birthYear: dto.date_of_birth == null ? '' : String(dto.date_of_birth),
      gender: genderLabel(dto.gender),
      province: dto.province_city ?? '',
      ward: dto.ward_commune ?? '',
      street: dto.street_address ?? '',
    },
  };
}

/** `query` is the keyword (name or phone); an empty one is left out and lists everybody. */
export async function listPersons(query: string): Promise<PersonRow[]> {
  const keyword = query.trim();
  const page = await adminService.listPersons({ query: { keyword: keyword === '' ? undefined : keyword, page_size: 100 } });
  return (page.items ?? []).map(personRow);
}

export async function savePerson(values: Record<string, string>, id?: string): Promise<void> {
  const fields: Record<string, string> = {};
  const name = text(values, 'name');
  const phone = text(values, 'phone').replace(/\s/g, '');
  const birthDate = text(values, 'birthDate');
  if (name === '') {
    fields.name = 'Nhập họ tên.';
  }
  checkPhone(phone, 'phone', fields);
  checkDate(birthDate, 'birthDate', fields);
  throwIfAny(fields);

  const address = {
    province_city: optional(values, 'province'),
    ward_commune: optional(values, 'ward'),
    street_address: optional(values, 'street'),
  };
  const gender = genderValue(values.gender);
  const messages = { USER_PHONE_ALREADY_EXISTS: { field: 'phone', message: 'Số điện thoại này đã có người dùng.' } };

  if (id === undefined) {
    // The backend does not refuse a phone that another person has (BE-16): check first.
    const owner = await findPersonByPhone(phone);
    if (owner) {
      throw new AdminFieldError({ phone: `Số điện thoại này đã thuộc về ${owner.full_name ?? 'một người khác'}.` });
    }
    await translateErrors(
      adminService.createPerson({
        body: {
          full_name: name,
          phone_number: phone,
          citizen_id: optional(values, 'citizenId'),
          date_of_birth: birthDate || undefined,
          gender,
          ...address,
        },
      }),
      messages,
    );
    return;
  }

  const owner = await findPersonByPhone(phone);
  if (owner && String(owner.person_id) !== id) {
    throw new AdminFieldError({ phone: `Số điện thoại này đã thuộc về ${owner.full_name ?? 'một người khác'}.` });
  }
  await translateErrors(
    adminService.updatePerson({
      params: { person_id: Number(id) },
      body: { full_name: name, phone_number: phone, date_of_birth: birthDate || undefined, gender, ...address },
    }),
    messages,
  );
}

// --- Branches with their ids ------------------------------------------------------------------------------------------------

export type BranchChoice = { id: number; name: string };

export async function listBranchChoices(): Promise<BranchChoice[]> {
  const page = await topologyService.getListBranches({ query: { page_size: 100 } });
  return (page.items ?? [])
    .filter((item: BranchResponse) => item.branch_id != null && item.branch_name)
    .map((item) => ({ id: item.branch_id as number, name: item.branch_name as string }));
}

function branchIdOf(branches: BranchChoice[], name: string, fields: Record<string, string>): number {
  const branch = branches.find((item) => item.name === name);
  if (!branch) {
    fields.branch = 'Chọn một chi nhánh.';
    return 0;
  }
  return branch.id;
}

// --- A5 Nhân viên -------------------------------------------------------------------------------------------------------------

function staffRow(dto: AdminStaffResponse): PersonRow {
  const name = dto.full_name ?? '';
  return {
    id: String(dto.person_id ?? ''),
    title: name,
    subtitle: [dto.phone_number ?? '', dto.branch_name ?? ''].filter((part) => part !== '').join(' · '),
    initials: initialsOf(name),
    values: { phone: dto.phone_number ?? '', branch: dto.branch_name ?? '' },
  };
}

/** `branchId` undefined is every branch; an empty keyword is left out and lists everybody. */
export async function listStaff(query: string, branchId?: number): Promise<PersonRow[]> {
  const keyword = query.trim();
  const page = await adminService.listStaff({
    query: { keyword: keyword === '' ? undefined : keyword, branch_id: branchId, page_size: 100 },
  });
  return (page.items ?? []).map(staffRow);
}

/** Creates the staff row of the person with this phone, or moves an existing staff member (`personId`) to another branch. */
export async function saveStaff(values: Record<string, string>, branches: BranchChoice[], personId?: string): Promise<void> {
  const fields: Record<string, string> = {};
  const phone = text(values, 'phone').replace(/\s/g, '');
  if (personId === undefined) {
    checkPhone(phone, 'phone', fields);
  }
  const branchId = branchIdOf(branches, values.branch ?? '', fields);
  throwIfAny(fields);

  if (personId !== undefined) {
    await adminService.updateStaff({ params: { person_id: Number(personId) }, body: { branch_id: branchId } });
    return;
  }
  const id = await requirePersonByPhone(phone);
  await translateErrors(adminService.createStaff({ body: { person_id: id, branch_id: branchId } }), {
    PERSON_ALREADY_REGISTERED_AS_EMPLOYEE: { field: 'phone', message: 'Người này đã là nhân viên.' },
  });
}

// --- A4 Bệnh nhân: add and edit -------------------------------------------------------------------------------------------------

// The backend accepts exactly these occupations (without marks); the form shows the label.
const OCCUPATIONS: { value: string; label: string }[] = [
  { value: 'Cong nhan', label: 'Công nhân' },
  { value: 'Nong dan', label: 'Nông dân' },
  { value: 'Hoc sinh - Sinh vien', label: 'Học sinh - Sinh viên' },
  { value: 'Can bo cong chuc', label: 'Cán bộ công chức' },
  { value: 'Khac', label: 'Khác' },
];

export const OCCUPATION_NONE = 'Chưa rõ';
export const OCCUPATION_OPTIONS: readonly string[] = [OCCUPATION_NONE, ...OCCUPATIONS.map((item) => item.label)];

export function emptyPatientValues(): Record<string, string> {
  return {
    phone: '',
    occupation: OCCUPATION_NONE,
    ethnicity: '',
    insurance: '',
    insuranceUntil: '',
    emergencyName: '',
    emergencyPhone: '',
  };
}

/** The form values of an existing patient (the screen shows the phone, read-only). */
export async function getPatientValues(personId: string): Promise<Record<string, string>> {
  const dto = await adminService.getPatient({ params: { person_id: Number(personId) } });
  return {
    phone: dto.phone_number ?? '',
    occupation: OCCUPATIONS.find((item) => item.value === dto.occupation)?.label ?? OCCUPATION_NONE,
    ethnicity: dto.ethnicity ?? '',
    insurance: dto.health_insurance_number ?? '',
    insuranceUntil: dto.health_insurance_valid_until ?? '',
    emergencyName: dto.emergency_contact_name_and_address ?? '',
    emergencyPhone: dto.emergency_contact_phone_number ?? '',
  };
}

/** Creates the patient row of the person with this phone, or updates patient `personId`. */
export async function savePatient(values: Record<string, string>, personId?: string): Promise<void> {
  const fields: Record<string, string> = {};
  const phone = text(values, 'phone').replace(/\s/g, '');
  if (personId === undefined) {
    checkPhone(phone, 'phone', fields);
  }
  checkDate(text(values, 'insuranceUntil'), 'insuranceUntil', fields);
  checkPhone(text(values, 'emergencyPhone'), 'emergencyPhone', fields, false);
  throwIfAny(fields);

  const body = {
    occupation: OCCUPATIONS.find((item) => item.label === values.occupation)?.value,
    ethnicity: optional(values, 'ethnicity'),
    health_insurance_number: optional(values, 'insurance'),
    health_insurance_valid_until: optional(values, 'insuranceUntil'),
    emergency_contact_name_and_address: optional(values, 'emergencyName'),
    emergency_contact_phone_number: optional(values, 'emergencyPhone'),
  };
  const messages = {
    PERSON_ALREADY_REGISTERED_AS_PATIENT: { field: 'phone', message: 'Người này đã có hồ sơ bệnh nhân.' },
    PATIENT_HIS_CODE_ALREADY_EXISTS: { field: 'insurance', message: 'Mã này đã thuộc về bệnh nhân khác.' },
  };

  if (personId !== undefined) {
    await translateErrors(adminService.updatePatient({ params: { person_id: Number(personId) }, body }), messages);
    return;
  }
  const id = await requirePersonByPhone(phone);
  await translateErrors(adminService.createPatient({ body: { person_id: id, ...body } }), messages);
}
