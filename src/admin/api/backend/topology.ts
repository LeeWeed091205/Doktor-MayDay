import type { BranchResponse, ClinicResponse } from '@/shared/api/generated/schema';
import * as topologyService from '@/shared/api/services/topology';

// Branches and clinics of the backend (TOPOLOGY_*), for the screens under src/admin/pages/app/branches/ (A8, A9).
// Those screens only open when EXPO_PUBLIC_API_URL is set (the menu row is hidden without it), so this module has no mock:
// see docs/tasks/5-admin-man-moi.md.

export type Branch = {
  id: string;
  name: string;
  address: string;
  /** '' when the branch has no phone number. */
  phone: string;
  isActive: boolean;
};

export type Clinic = {
  id: string;
  branchId: string;
  name: string;
};

export type BranchInput = {
  name: string;
  address: string;
  phone: string;
  isActive: boolean;
};

function toBranch(dto: BranchResponse): Branch {
  return {
    id: dto.branch_id == null ? '' : String(dto.branch_id),
    name: dto.branch_name ?? '',
    address: dto.address ?? '',
    phone: dto.phone_number ?? '',
    isActive: dto.is_active ?? true,
  };
}

function toClinic(dto: ClinicResponse): Clinic {
  return {
    id: dto.clinic_id == null ? '' : String(dto.clinic_id),
    branchId: dto.branch_id == null ? '' : String(dto.branch_id),
    name: dto.clinic_name ?? '',
  };
}

/** The screen loads one page of 100 and filters no further. A blank keyword is left out of the query. */
export async function listBranches(keyword: string): Promise<Branch[]> {
  const trimmed = keyword.trim();
  const page = await topologyService.getListBranches({
    query: { page: 1, page_size: 100, ...(trimmed === '' ? {} : { keyword: trimmed }) },
  });
  return (page.items ?? []).map(toBranch);
}

export async function getBranch(id: string): Promise<Branch> {
  return toBranch(await topologyService.getBranch({ params: { branch_id: Number(id) } }));
}

export async function createBranch(input: BranchInput): Promise<Branch> {
  const phone = input.phone.trim();
  const dto = await topologyService.createBranch({
    body: {
      branch_name: input.name.trim(),
      address: input.address.trim(),
      ...(phone === '' ? {} : { phone_number: phone }),
      is_active: input.isActive,
    },
  });
  return toBranch(dto);
}

export async function updateBranch(id: string, input: BranchInput): Promise<Branch> {
  const dto = await topologyService.updateBranch({
    params: { branch_id: Number(id) },
    body: {
      branch_name: input.name.trim(),
      address: input.address.trim(),
      phone_number: input.phone.trim(),
      is_active: input.isActive,
    },
  });
  return toBranch(dto);
}

/** A branch that still has clinics or staff is refused with 1005 `BRANCH_HAS_DEPENDENCIES`. */
export async function deleteBranch(id: string): Promise<void> {
  await topologyService.deleteBranch({ params: { branch_id: Number(id) } });
}

export async function listClinics(branchId: string): Promise<Clinic[]> {
  const list = await topologyService.listClinics({ params: { branch_id: Number(branchId) } });
  return (list ?? []).map(toClinic);
}

export async function getClinic(id: string): Promise<Clinic> {
  return toClinic(await topologyService.getClinic({ params: { clinic_id: Number(id) } }));
}

/** A name already used in the branch is refused with 1005 `CLINIC_NAME_ALREADY_EXISTS`. */
export async function createClinic(branchId: string, name: string): Promise<Clinic> {
  const dto = await topologyService.createClinic({
    params: { branch_id: Number(branchId) },
    body: { clinic_name: name.trim() },
  });
  return toClinic(dto);
}

export async function updateClinic(id: string, name: string): Promise<Clinic> {
  const dto = await topologyService.updateClinic({ params: { clinic_id: Number(id) }, body: { clinic_name: name.trim() } });
  return toClinic(dto);
}

/** A clinic with exam sessions is refused with 1005 `CLINIC_HAS_EXAM_SESSIONS`. */
export async function deleteClinic(id: string): Promise<void> {
  await topologyService.deleteClinic({ params: { clinic_id: Number(id) } });
}
