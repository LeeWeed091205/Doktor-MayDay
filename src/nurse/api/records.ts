import { getStimulation, type Stimulation } from '@/doctor/api/exam-orders';
import { listVitalSigns as listDoctorVitalSigns, type VitalSigns } from '@/doctor/api/exam-findings';
import { getExam as getDoctorExam, listExams as listDoctorExams, type ExamDetail, type ExamSummary } from '@/doctor/api/exams';
import {
  getMedicalRecord,
  listMedicalRecords,
  type MedicalRecordDetail,
  type MedicalRecordPage,
} from '@/doctor/api/medical-records';
import { ApiError, getApiBaseUrl } from '@/shared/api/client';
import { getBranch, getEmployeeProfileRecord, getPersonProfile } from '@/shared/api/profile';

/**
 * Data of the nurse app. It reads the same records, exams and stimulation tests as the doctor app, through the same functions
 * on the generated services, so both follow the API design together. There is no mock: without `EXPO_PUBLIC_API_TARGET` a
 * screen shows the load error.
 * The API design lets a nurse read the stimulation test and the profile, but not the records, exams and vital signs
 * (`@PreAuthorize` ADMIN, DOCTOR, PATIENT): those answer 1003 for a nurse account. See src/nurse/README.md.
 */

function requireRealApi(): void {
  if (getApiBaseUrl() === undefined) {
    throw new ApiError('Chưa cấu hình máy chủ: đặt EXPO_PUBLIC_API_TARGET (local hoặc vps) trong .env.');
  }
}

/** One page of the records; page 1 is the first. */
export async function listRecords(page = 1): Promise<MedicalRecordPage> {
  requireRealApi();
  return listMedicalRecords({}, page);
}

export async function getRecord(recordId: string): Promise<MedicalRecordDetail> {
  requireRealApi();
  return getMedicalRecord(recordId);
}

/** The visits of one record. */
export async function listExams(recordId: string): Promise<ExamSummary[]> {
  requireRealApi();
  return listDoctorExams(recordId);
}

export async function getExam(examId: string): Promise<ExamDetail> {
  requireRealApi();
  return getDoctorExam(examId);
}

export async function listVitalSigns(examId: string): Promise<VitalSigns[]> {
  requireRealApi();
  return listDoctorVitalSigns(examId);
}

/** The stimulation test of an exam; its `session` is null when the exam has none. */
export async function getStimulationTest(recordId: string, examId: string): Promise<Stimulation> {
  requireRealApi();
  return getStimulation(recordId, examId);
}

export type NurseProfile = { name: string; contact: string; branch: string };

/** Name and phone of the account, and the name of the branch when the account has an employee record. */
export async function getNurseProfile(): Promise<NurseProfile> {
  requireRealApi();
  const person = await getPersonProfile();
  let branch = '';
  try {
    const { branch_id: branchId } = await getEmployeeProfileRecord();
    if (branchId !== null) branch = (await getBranch(branchId)).branch_name;
  } catch {
    // No employee record or no branch: the branch line stays "—".
  }
  return { name: person.full_name ?? '', contact: person.phone_number || '—', branch: branch || '—' };
}
