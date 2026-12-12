import type { PatientGender } from '@/doctor/api/patients';
import { normalizePhone } from '@/shared/components/patients/validate';

// ASSUMPTION: the backend has not published a contract yet (B2), so this module is mock-only, like `auth.ts` and `patients.ts`.
// Fictional data only: the HIS record below is the sample of the patient design (BN-11).

export type IntakePhoto = {
  id: string;
  uri: string;
  status: 'uploading' | 'done' | 'failed';
  /** 0 to 100 while `uploading`. */
  progress: number;
};

export type LesionType = 'urticaria' | 'angioedema' | 'both';

/** How long a single wheal lasts (BN-15). */
export type PapuleDuration = 'under1h' | '1to24h' | 'over24h';

/** BN-16: how the lesion looks today against the saved photo. */
export type Comparison = 'better' | 'same' | 'worse';

/** The four groups of BN-17 and what the patient wrote under each one ticked. */
export type TriggerGroup = 'food' | 'drug' | 'insect' | 'other';

/** BN-17: has the patient reacted the same way to this factor before. */
export type SimilarReaction = 'yes' | 'no' | 'unknown';

/** BN-18: history of anaphylaxis or allergy. */
export type AllergyHistory = 'none' | 'anaphylaxis' | 'allergy';

export type ConditionId = 'asthma' | 'copd' | 'rhinitis' | 'cardio' | 'syncope' | 'mast' | 'eczema' | 'none';

/** What the patient has answered so far, shared by the intake screens (BN-10 onwards). */
export type IntakeDraft = {
  /** BN-10: has been examined at the hospital before. */
  seenAtHospital: boolean;
  hisCode: string;
  /** The administrative fields were filled from the HIS record. */
  fromHis: boolean;
  fullName: string;
  birthYear: string;
  gender?: PatientGender;
  phone: string;
  heightCm: string;
  weightKg: string;
  occupation: string;
  lesionType?: LesionType;
  photos: IntakePhoto[];
  /** BN-15: the condition has lasted at least 6 weeks. */
  over6Weeks?: boolean;
  papuleDuration?: PapuleDuration;
  comparison?: Comparison;
  /** BN-17: a group is ticked when it has a key, and the value is what the patient wrote about it. */
  triggers: Partial<Record<TriggerGroup, string>>;
  similarReaction?: SimilarReaction;
  /** BN-18 */
  allergyHistory?: AllergyHistory;
  allergyAgent: string;
  conditions: ConditionId[];
};

export type HisRecord = Pick<
  IntakeDraft,
  'fullName' | 'birthYear' | 'gender' | 'phone' | 'heightCm' | 'weightKg' | 'occupation'
>;

export const MOCK_HIS_CODE = 'DL-2026-04127';
/** A number already attached to a record: BN-12 appears when it is typed on BN-11 (not for the HIS record's own number). */
export const MOCK_PHONE_IN_USE = '0912345678';

const MOCK_HIS_RECORD: HisRecord = {
  fullName: 'Nguyễn Thị M.',
  birthYear: '1991',
  gender: 'female',
  phone: '0912 345 421',
  heightCm: '158',
  weightKg: '52',
  occupation: 'Nông dân',
};

const MOCK_LATENCY_MS = 400;

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** The HIS record of a patient code, or null when there is none. */
export async function lookupHis(code: string): Promise<HisRecord | null> {
  await wait(MOCK_LATENCY_MS);
  return code.trim().toUpperCase() === MOCK_HIS_CODE ? MOCK_HIS_RECORD : null;
}

/**
 * Whether a phone number already belongs to a record. It answers yes or no and nothing else: BN-12 must never show the
 * name or any data of an existing record.
 */
export async function checkPhoneInUse(phone: string): Promise<boolean> {
  await wait(MOCK_LATENCY_MS);
  return normalizePhone(phone) === MOCK_PHONE_IN_USE;
}

export type PreviousPhoto = {
  /** dd.mm.yyyy, as BN-16 prints it. */
  takenOn: string;
};

/**
 * The patient's last saved photo, or null when there is none (BN-16 is then skipped). ASSUMPTION: the backend does not keep a photo
 * history yet (the design says it needs one); only the HIS sample patient has a previous photo in the mock.
 */
export async function getPreviousPhoto(hisCode: string): Promise<PreviousPhoto | null> {
  await wait(MOCK_LATENCY_MS / 2);
  return hisCode.trim().toUpperCase() === MOCK_HIS_CODE ? { takenOn: '28.08.2026' } : null;
}

// The last draft the mock "server" stored, so screens outside the intake group (the AAS7 entry of BN-60) can read it.
let savedDraft: IntakeDraft | null = null;

/** The last stored draft, or null when the patient has not filled the intake in this run of the app. */
export function getSavedDraft(): IntakeDraft | null {
  return savedDraft;
}

/** Pretends to store the draft; the answer is the time shown as "Đã lưu". */
export async function saveDraft(draft: IntakeDraft): Promise<{ savedAt: Date }> {
  await wait(MOCK_LATENCY_MS / 2);
  savedDraft = draft;
  return { savedAt: new Date() };
}

const UPLOAD_STEPS = 8;
const UPLOAD_STEP_MS = 250;

/** BN-73: "Retry 3 lần có backoff". The first try is not counted, so a photo is tried up to 4 times. */
export const UPLOAD_RETRIES = 3;
const UPLOAD_BACKOFF_MS = 500;

// Dev switch (dev page): make every upload fail, to reach BN-73 without a real network error.
let uploadFails = false;

export function setUploadScenario(scenario: 'ok' | 'fail') {
  uploadFails = scenario === 'fail';
}

/** Pretends to upload a photo, reporting 0 to 100 as it goes. */
export async function uploadPhoto(_uri: string, onProgress: (percent: number) => void): Promise<void> {
  for (let step = 1; step <= UPLOAD_STEPS; step += 1) {
    await wait(UPLOAD_STEP_MS);
    if (uploadFails && step === Math.ceil(UPLOAD_STEPS / 2)) {
      throw new Error('upload failed');
    }
    onProgress(Math.round((step / UPLOAD_STEPS) * 100));
  }
}

/** `uploadPhoto` with up to `UPLOAD_RETRIES` retries, waiting 0.5 s, 1 s, 2 s between them. Rejects when the last try fails. */
export async function uploadPhotoWithRetry(uri: string, onProgress: (percent: number) => void): Promise<void> {
  for (let attempt = 0; ; attempt += 1) {
    try {
      onProgress(0);
      await uploadPhoto(uri, onProgress);
      return;
    } catch (error) {
      if (attempt >= UPLOAD_RETRIES) {
        throw error;
      }
      await wait(UPLOAD_BACKOFF_MS * 2 ** attempt);
    }
  }
}
