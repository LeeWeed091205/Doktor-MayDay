import type { PatientGender } from '@/doctor/api/patients';

export function genderLabel(gender: PatientGender): string {
  return gender === 'female' ? 'Nữ' : 'Nam';
}
