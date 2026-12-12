import { getSavedDraft } from '@/patient/api/intake';
import { branchFor, type IntakeBranch } from '@/patient/logic/branching';
import type { AnswerValue, Answers } from '@/patient/logic/record/types';

// ASSUMPTION: the backend has not published a contract yet (B2), so this module is mock-only, like `patient-intake.ts`. The shape
// of an answer (one value per question id, objects for drug cards and family members) is a guess; it must be checked against the
// contract when it arrives. Fictional data only.

const MOCK_LATENCY_MS = 300;

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// What the mock "server" holds, so a screen that is left and opened again finds the answers.
const stored: Record<IntakeBranch, Answers> = { A: {}, B: {} };

type SaveScenario = 'ok' | 'fail' | 'conflict';
let saveScenario: SaveScenario = 'ok';

/**
 * Dev page only: 'fail' makes every `saveAnswer` reject, to see "Lỗi lưu" and "Thử lại". 'conflict' makes the next save of the
 * drug question (B.6) come back as an edit conflict (BN-75) and then returns to 'ok'.
 */
export function setRecordSaveScenario(scenario: SaveScenario): void {
  saveScenario = scenario;
}

/** One side of an edit conflict. */
export type ConflictVersion = {
  value: AnswerValue;
  /** "Loratadin 10mg · 1 viên/ngày · sửa 09:41" */
  summary: string;
};

/** The same answer changed on this phone and on another device (BN-75). Only answers the patient typed can conflict. */
export type AnswerConflict = {
  id: string;
  /** "Thuốc 1 · Liều dùng" */
  title: string;
  local: ConflictVersion;
  server: ConflictVersion;
};

export type ConflictChoice = 'local' | 'server';

/** What `saveAnswer` returns: a conflict instead of storing, or nothing special when the answer was stored. */
export type SaveResult = { conflict?: AnswerConflict };

// The question the 'conflict' scenario hits: the drug cards of B.6, the design's example ("Thuốc 1 · Liều dùng").
const CONFLICT_QUESTION_ID = 'B6.meds';

// ASSUMPTION: the texts of the two versions are the design's sample; the server version is the patient's list with the dose of the
// first drug changed to the design's "2 viên/ngày". The real conflict comes from the backend (B2).
function buildConflict(id: string, value: AnswerValue): AnswerConflict {
  const serverValue =
    Array.isArray(value) && typeof value[0] === 'object'
      ? [{ ...(value[0] as Record<string, unknown>), dose: '2 viên/ngày' }, ...(value.slice(1) as Record<string, unknown>[])]
      : value;
  return {
    id,
    title: 'Thuốc 1 · Liều dùng',
    local: { value, summary: 'Loratadin 10mg · 1 viên/ngày · sửa 09:41' },
    server: { value: serverValue, summary: 'Loratadin 10mg · 2 viên/ngày · sửa 09:38 trên máy tính bảng' },
  };
}

/** The answers stored for a branch (empty when nothing was answered yet). */
export async function loadAnswers(branch: IntakeBranch): Promise<Answers> {
  await wait(MOCK_LATENCY_MS / 2);
  return { ...stored[branch] };
}

/**
 * Stores one answer. Rejects while the scenario is 'fail'; nothing is stored then. In the 'conflict' scenario the drug question
 * comes back with a conflict and nothing is stored until `resolveConflict`.
 */
export async function saveAnswer(branch: IntakeBranch, id: string, value: AnswerValue): Promise<SaveResult> {
  await wait(MOCK_LATENCY_MS);
  if (saveScenario === 'fail') {
    throw new Error('save failed');
  }
  if (saveScenario === 'conflict' && id === CONFLICT_QUESTION_ID) {
    saveScenario = 'ok';
    return { conflict: buildConflict(id, value) };
  }
  stored[branch] = { ...stored[branch], [id]: value };
  return {};
}

/** Keeps the version the patient chose, stores it and returns it. */
export async function resolveConflict(branch: IntakeBranch, conflict: AnswerConflict, choice: ConflictChoice): Promise<AnswerValue> {
  await wait(MOCK_LATENCY_MS);
  const kept = choice === 'local' ? conflict.local.value : conflict.server.value;
  stored[branch] = { ...stored[branch], [conflict.id]: kept };
  return kept;
}

export type SubmittedRecord = {
  /** The record number printed on BN-A10. */
  code: string;
  sentAt: Date;
};

/** Pretends to send the record to the doctor. */
export async function submitRecord(_branch: IntakeBranch): Promise<SubmittedRecord> {
  await wait(MOCK_LATENCY_MS);
  return { code: 'HS-2026-00431', sentAt: new Date() };
}

/** What a lesion photo of a visit shows (BN-B10). */
export type LesionType = 'papule' | 'angio' | 'other';

export type VisitPhoto = {
  id: string;
  /** Local `uri` of a photo taken now; the earlier visits have none and show a stand-in tile. */
  uri?: string;
};

export type Visit = {
  id: string;
  /** "Lần khám 1 · 12.06.2026" */
  title: string;
  /** "Sẩn phù · lưng, cánh tay"; the current visit has none and shows its lesion type instead. */
  summary?: string;
  /** The visit of today: the only one the patient adds photos to. */
  today: boolean;
  lesionType?: LesionType;
  photos: VisitPhoto[];
};

// ASSUMPTION: the visits and their photos are fictional (the design draws three) and the pictures are not uploaded: BN-B10 says the
// photo storage is shared with the photo matching of Bước 3 and waits for the BA. Mock-only like the rest of this module.
let visits: Visit[] = [
  {
    id: 'visit-1',
    title: 'Lần khám 1 · 12.06.2026',
    summary: 'Sẩn phù · lưng, cánh tay',
    today: false,
    lesionType: 'papule',
    photos: [{ id: 'visit-1-a' }, { id: 'visit-1-b' }, { id: 'visit-1-c' }],
  },
  {
    id: 'visit-2',
    title: 'Lần khám 2 · 28.07.2026',
    summary: 'Phù mạch · môi trên',
    today: false,
    lesionType: 'angio',
    photos: [{ id: 'visit-2-a' }, { id: 'visit-2-b' }, { id: 'visit-2-c' }],
  },
  { id: 'visit-3', title: 'Lần khám 3 · hôm nay', today: true, photos: [] },
];

/** The visits with their photos, oldest first, the visit of today last. */
export async function listVisitPhotos(): Promise<Visit[]> {
  await wait(MOCK_LATENCY_MS / 2);
  return visits.map((visit) => ({ ...visit, photos: [...visit.photos] }));
}

/** Adds a photo to a visit; `lesionType` is the type the patient chose for it, if any. */
export async function addVisitPhoto(visitId: string, uri: string, lesionType?: LesionType): Promise<VisitPhoto> {
  await wait(MOCK_LATENCY_MS);
  const photo: VisitPhoto = { id: `photo-${Date.now()}`, uri };
  visits = visits.map((visit) =>
    visit.id === visitId ? { ...visit, lesionType: lesionType ?? visit.lesionType, photos: [...visit.photos, photo] } : visit,
  );
  return photo;
}

/** Deletes every photo of a visit (plan 06 asks twice before calling it). */
export async function removeVisitPhotos(visitId: string): Promise<void> {
  await wait(MOCK_LATENCY_MS);
  visits = visits.map((visit) => (visit.id === visitId ? { ...visit, photos: [] } : visit));
}

/**
 * The branch a patient continues the record in, from the last intake draft (BN-15 decides it). Null when there is no draft in this
 * run of the app: the patient then starts at the intake.
 */
export function getRecordBranch(): IntakeBranch | null {
  const draft = getSavedDraft();
  return draft ? branchFor(draft.over6Weeks === true) : null;
}
