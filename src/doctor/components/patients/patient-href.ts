import type { Href } from 'expo-router';

import { findRecordToOpen } from '@/doctor/api/patients';
import { Routes } from '@/routes';

/**
 * Where tapping a patient leads now that BS-23 is gone: the patient card sits on their record (D3). A patient without a
 * record gets the new-record screen (D2), already filled in with them.
 */
export async function patientHref(id: string, name: string): Promise<Href> {
  const recordId = await findRecordToOpen(id);
  return recordId === null
    ? (`${Routes.doctor.newMedicalRecord}?patientId=${id}&name=${encodeURIComponent(name)}` as Href)
    : Routes.doctor.medicalRecord(recordId, name);
}
