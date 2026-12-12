import type { PatientGender } from '@/api/patients';

export function genderLabel(gender: PatientGender): string {
  return gender === 'female' ? 'Nữ' : 'Nam';
}
