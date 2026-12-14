import type { PersonProfileResponse } from '@/shared/api/generated/schema';
import * as profileService from '@/shared/api/services/profile';
import * as topologyService from '@/shared/api/services/topology';

export type StaffProfile = {
  person: PersonProfileResponse;
  /** Name of the branch the employee belongs to, or '' when the employee has none. */
  branchName: string;
};

/**
 * The person and branch of a signed-in doctor or admin (PROFILE_PERSON_GET, PROFILE_EMPLOYEE_GET, TOPOLOGY_GET_BRANCH).
 * PROFILE_EMPLOYEE_GET only returns `person_id` and `branch_id`, so the branch name needs a second call. A patient
 * cannot call it: the backend refuses PROFILE_EMPLOYEE_GET for a patient account.
 */
export async function getStaffProfile(): Promise<StaffProfile> {
  const [person, employee] = await Promise.all([
    profileService.getPersonProfile(),
    profileService.getEmployeeProfile(),
  ]);
  // The backend sends null, not an absent field, for a missing value.
  if (employee.branch_id == null) {
    return { person, branchName: '' };
  }
  const branch = await topologyService.getBranch({ params: { branch_id: employee.branch_id } });
  return { person, branchName: branch.branch_name ?? '' };
}
