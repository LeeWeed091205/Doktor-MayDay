import type { PatientGender } from '@/doctor/api/patients';

export function genderLabel(gender?: PatientGender): string {
  if (!gender) {
    return '';
  }
  return gender === 'female' ? 'Nữ' : 'Nam';
}
