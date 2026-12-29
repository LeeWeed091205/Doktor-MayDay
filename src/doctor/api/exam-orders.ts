import type { RecordSection, RecordType } from '@/doctor/api/medical-records';
import type { ChoiceOption, SectionField, SectionGroup } from '@/doctor/api/record-sections';
import { ApiError } from '@/shared/api/client';
import type {
  ActivityAssessmentResponse,
  LabResultResponse,
  PromsResponse,
  PrescriptionItemRequest,
  PrescriptionResponse,
  StimulationTestResultInput,
  StimulationTestResultResponse,
  StimulationTestSessionDetailResponse,
  StopInstructionRequest,
  UpdateStimulationTestResultRequest,
  UpsertActivityAssessmentRequest,
  UpsertLabResultsRequest,
  UpsertPromsRequest,
  UpsertStimulationTestSessionRequest,
} from '@/shared/api/generated/schema';
import * as activityService from '@/shared/api/services/activity-assessment';
import * as examsService from '@/shared/api/services/exams';
import * as prescriptionsService from '@/shared/api/services/prescriptions';
import * as promsService from '@/shared/api/services/proms';

// The parts D6d–D6g of an exam (task 3.7): activity scores and PROMs, lab results, stimulation tests and prescriptions.
// Backend only, like exams.ts. D6d (GET/PUT /activity-assessments and /proms) only exists for a chronic (MAN) exam.

type Field<Req, Res> = Omit<SectionField, 'key' | 'read' | 'when'> & {
  key: Extract<keyof Req, string>;
  read: Extract<keyof Res, string>;
  when?: { key: Extract<keyof Req, string>; is: readonly (string | boolean)[] };
};

/** Checks the field names against the request and response types, so `tsc` fails when the backend renames one. */
function groups<Req, Res>(list: { title?: string; fields: Field<Req, Res>[] }[]): SectionGroup[] {
  return list;
}

/** True for the backend's "not found" answers, which here mean "nothing saved yet". */
function isNotFound(error: unknown, keys: string[]): boolean {
  return error instanceof ApiError && (error.status === 404 || (error.errorKey !== undefined && keys.includes(error.errorKey)));
}

/** Copies the body without its empty values: the backend's create calls want a field left out, not null. */
function withoutEmpty(body: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(body).filter(([, value]) => value !== null && value !== undefined));
}

// --- D6d Mức độ hoạt động (PROMs) -------------------------------------------------------------------------------------------

type ActivityReq = UpsertActivityAssessmentRequest;
type ActivityRes = ActivityAssessmentResponse;
type PromsReq = UpsertPromsRequest;
type PromsRes = PromsResponse;

// HSS7 / ISS7 are 0–21 and the UAS7 total 0–42; the backend refuses a number outside that and fills a blank total in from HSS7 + ISS7.
export const ACTIVITY_GROUPS = groups<ActivityReq, ActivityRes>([
  {
    title: 'HSS7 – số sẩn phù 7 ngày (0–21)',
    fields: [
      { key: 'hss7_wheal_without_medication', read: 'hss7_wheal_without_medication', label: 'Không dùng thuốc', kind: 'int' },
      { key: 'hss7_wheal_with_regular_medication', read: 'hss7_wheal_with_regular_medication', label: 'Dùng thuốc đều', kind: 'int' },
      { key: 'hss7_wheal_with_irregular_medication', read: 'hss7_wheal_with_irregular_medication', label: 'Dùng thuốc không đều', kind: 'int' },
    ],
  },
  {
    title: 'ISS7 – mức ngứa 7 ngày (0–21)',
    fields: [
      { key: 'iss7_itch_without_medication', read: 'iss7_itch_without_medication', label: 'Không dùng thuốc', kind: 'int' },
      { key: 'iss7_itch_with_regular_medication', read: 'iss7_itch_with_regular_medication', label: 'Dùng thuốc đều', kind: 'int' },
      { key: 'iss7_itch_with_irregular_medication', read: 'iss7_itch_with_irregular_medication', label: 'Dùng thuốc không đều', kind: 'int' },
    ],
  },
  {
    title: 'UAS7 – tổng điểm (0–42, để trống để tự cộng HSS7 + ISS7)',
    fields: [
      { key: 'uas7_total_without_medication', read: 'uas7_total_without_medication', label: 'Không dùng thuốc', kind: 'int' },
      { key: 'uas7_total_with_regular_medication', read: 'uas7_total_with_regular_medication', label: 'Dùng thuốc đều', kind: 'int' },
      { key: 'uas7_total_with_irregular_medication', read: 'uas7_total_with_irregular_medication', label: 'Dùng thuốc không đều', kind: 'int' },
    ],
  },
  {
    fields: [
      { key: 'has_seven_days_data', read: 'has_seven_days_data', label: 'Có đủ dữ liệu 7 ngày', kind: 'bool' },
      { key: 'notes', read: 'notes', label: 'Ghi chú', kind: 'text', multiline: true },
    ],
  },
]);

export const PROMS_GROUPS = groups<PromsReq, PromsRes>([
  {
    title: 'Điểm PROMs',
    fields: [
      { key: 'uct_score', read: 'uct_score', label: 'UCT (0–16)', kind: 'int' },
      { key: 'aect_score', read: 'aect_score', label: 'AECT (0–16)', kind: 'int' },
      { key: 'act_legacy_score', read: 'act_legacy_score', label: 'ACT cũ (0–16)', kind: 'int' },
      { key: 'dlqi_score', read: 'dlqi_score', label: 'DLQI (0–30)', kind: 'int' },
      { key: 'cu_q2ol_score', read: 'cu_q2ol_score', label: 'CU-Q2oL (0–999,99)', kind: 'decimal' },
    ],
  },
]);

/** The activity scores of the exam, or null when none were saved yet (404). */
export async function getActivity(examId: string): Promise<RecordSection | null> {
  try {
    return await activityService.getActivityAssessment({ query: { exam_id: Number(examId) } });
  } catch (error) {
    if (isNotFound(error, ['RESOURCE_NOT_FOUND'])) return null;
    throw error;
  }
}

/** Saves the activity scores of the exam; a blank field is sent as null. */
export async function saveActivity(examId: string, body: Record<string, unknown>): Promise<RecordSection> {
  return activityService.upsertActivityAssessment({ body: { ...(body as ActivityReq), exam_id: Number(examId) } });
}

/** The PROMs of the exam, or null when none were saved yet (404). */
export async function getProms(examId: string): Promise<RecordSection | null> {
  try {
    return await promsService.getProms({ query: { exam_id: Number(examId) } });
  } catch (error) {
    if (isNotFound(error, ['RESOURCE_NOT_FOUND'])) return null;
    throw error;
  }
}

/** Saves the PROMs of the exam; a blank field is sent as null. */
export async function saveProms(examId: string, body: Record<string, unknown>): Promise<RecordSection> {
  return promsService.upsertProms({ body: { ...(body as PromsReq), exam_id: Number(examId) } });
}

// --- D6e Cận lâm sàng -------------------------------------------------------------------------------------------------------

// Values the backend accepts for the qualitative MAN tests (LabResultServiceImpl).
const TRI_STATE: readonly ChoiceOption[] = [
  { value: 'Duong tinh', label: 'Dương tính' },
  { value: 'Am tinh', label: 'Âm tính' },
  { value: 'Chua lam', label: 'Chưa làm' },
];
const BINARY: readonly ChoiceOption[] = TRI_STATE.slice(0, 2);

type LabReq = UpsertLabResultsRequest;
type LabRes = LabResultResponse;

const COMMON_LABS: { title?: string; fields: Field<LabReq, LabRes>[] } = {
  title: 'Xét nghiệm chung',
  fields: [
    { key: 'performed_at', read: 'performed_at', label: 'Thời điểm thực hiện (25/12/2026 08:30)', kind: 'text' },
    { key: 'wbc', read: 'wbc', label: 'WBC (G/L)', kind: 'decimal' },
    { key: 'crp', read: 'crp', label: 'CRP (mg/L)', kind: 'decimal' },
    { key: 'total_ige', read: 'total_ige', label: 'IgE toàn phần (IU/mL)', kind: 'decimal' },
  ],
};

const OTHER_LABS: { title?: string; fields: Field<LabReq, LabRes>[] } = {
  title: 'Khác',
  fields: [
    { key: 'other_tests', read: 'other_tests', label: 'Xét nghiệm khác', kind: 'text', multiline: true },
    { key: 'other_lab_notes', read: 'other_lab_notes', label: 'Ghi chú cận lâm sàng', kind: 'text', multiline: true },
  ],
};

const ACUTE_LABS = groups<LabReq, LabRes>([
  COMMON_LABS,
  {
    title: 'Mày đay cấp',
    fields: [
      { key: 'lymphocytes', read: 'lymphocytes', label: 'Lympho (G/L)', kind: 'decimal' },
      { key: 'neutrophils', read: 'neutrophils', label: 'Bạch cầu trung tính (G/L)', kind: 'decimal' },
      { key: 'platelets', read: 'platelets', label: 'Tiểu cầu (G/L)', kind: 'decimal' },
      { key: 'acute_tryptase', read: 'acute_tryptase', label: 'Tryptase cấp (µg/L)', kind: 'decimal' },
      { key: 'baseline_tryptase', read: 'baseline_tryptase', label: 'Tryptase nền (µg/L)', kind: 'decimal' },
    ],
  },
  OTHER_LABS,
]);

const CHRONIC_LABS = groups<LabReq, LabRes>([
  COMMON_LABS,
  {
    title: 'Huyết học, tuyến giáp',
    fields: [
      { key: 'eosinophils', read: 'eosinophils', label: 'Bạch cầu ái toan (G/L)', kind: 'decimal' },
      { key: 'basophils', read: 'basophils', label: 'Bạch cầu ái kiềm (G/L)', kind: 'decimal' },
      { key: 'esr_1h', read: 'esr_1h', label: 'Máu lắng 1 giờ (mm)', kind: 'decimal' },
      { key: 'esr_2h', read: 'esr_2h', label: 'Máu lắng 2 giờ (mm)', kind: 'decimal' },
      { key: 'anti_tpo', read: 'anti_tpo', label: 'Anti-TPO (IU/mL)', kind: 'decimal' },
      { key: 'tsh', read: 'tsh', label: 'TSH (mIU/L)', kind: 'decimal' },
      { key: 'ft4', read: 'ft4', label: 'FT4 (pmol/L)', kind: 'decimal' },
      { key: 'ft3', read: 'ft3', label: 'FT3 (pmol/L)', kind: 'decimal' },
      { key: 'thyroid_ultrasound', read: 'thyroid_ultrasound', label: 'Siêu âm tuyến giáp', kind: 'text', multiline: true },
    ],
  },
  {
    title: 'Test tự miễn',
    fields: [
      {
        key: 'autologous_serum_skin_test_result',
        read: 'autologous_serum_skin_test_result',
        label: 'Test huyết thanh tự thân (ASST)',
        kind: 'choice',
        options: TRI_STATE,
      },
      {
        key: 'asst_wheal_diameter_mm',
        read: 'asst_wheal_diameter_mm',
        label: 'Đường kính sẩn ASST (mm)',
        kind: 'decimal',
        // The backend takes a diameter only with a positive serum test.
        when: { key: 'autologous_serum_skin_test_result', is: ['Duong tinh'] },
      },
      { key: 'anti_tpo_ige_result', read: 'anti_tpo_ige_result', label: 'IgE kháng TPO', kind: 'choice', options: TRI_STATE },
      {
        key: 'basophil_activation_test_result',
        read: 'basophil_activation_test_result',
        label: 'Test hoạt hoá basophil (BAT)',
        kind: 'choice',
        options: TRI_STATE,
      },
      { key: 'anti_il24_ige_result', read: 'anti_il24_ige_result', label: 'IgE kháng IL-24', kind: 'choice', options: TRI_STATE },
      { key: 'ana_hep2_result', read: 'ana_hep2_result', label: 'ANA HEp-2', kind: 'choice', options: BINARY },
    ],
  },
  OTHER_LABS,
]);

export function labGroups(type: RecordType | null): SectionGroup[] {
  return type === 'MAN' ? CHRONIC_LABS : ACUTE_LABS;
}

/** The lab results of the exam, or null when none were saved yet (LAB_RESULT_NOT_FOUND). */
export async function getLabResults(examId: string): Promise<RecordSection | null> {
  try {
    return await examsService.getLabResults({ query: { exam_id: Number(examId) } });
  } catch (error) {
    if (isNotFound(error, ['LAB_RESULT_NOT_FOUND'])) return null;
    throw error;
  }
}

/**
 * Saves the lab results of the exam. The upsert REPLACES them: every field shown is sent, an empty one as null. The time
 * is typed "DD/MM/YYYY HH:mm" and sent as ISO.
 */
export async function saveLabResults(
  recordId: string,
  examId: string,
  body: Record<string, unknown>,
  parseMoment: (text: string) => string | null,
): Promise<RecordSection> {
  const request = { ...body } as UpsertLabResultsRequest;
  if (typeof body.performed_at === 'string') {
    const iso = parseMoment(body.performed_at);
    if (!iso) throw new ApiError('Thời điểm thực hiện theo dạng 25/12/2026 08:30.');
    if (Date.parse(iso) > Date.now() + 60_000) throw new ApiError('Thời điểm thực hiện không được ở tương lai.');
    request.performed_at = iso;
  }
  return examsService.upsertLabResults({
    body: { ...request, record_id: Number(recordId), exam_id: Number(examId) },
  });
}

// --- D6f Test kích thích ------------------------------------------------------------------------------------------------------

export const STIMULATION_SESSION_GROUPS = groups<UpsertStimulationTestSessionRequest, StimulationTestSessionDetailResponse>([
  {
    title: 'Ngừng thuốc trước test',
    fields: [
      {
        key: 'antihistamine_discontinued',
        read: 'antihistamine_discontinued',
        label: 'Đã ngừng kháng histamin',
        kind: 'bool',
        required: true,
      },
      {
        key: 'antihistamine_discontinuation_days',
        read: 'antihistamine_discontinuation_days',
        label: 'Số ngày ngừng kháng histamin',
        kind: 'int',
        when: { key: 'antihistamine_discontinued', is: ['true'] },
        required: true,
      },
      {
        key: 'corticosteroid_discontinued',
        read: 'corticosteroid_discontinued',
        label: 'Đã ngừng corticoid',
        kind: 'bool',
        required: true,
      },
      {
        key: 'corticosteroid_discontinuation_days',
        read: 'corticosteroid_discontinuation_days',
        label: 'Số ngày ngừng corticoid',
        kind: 'int',
        when: { key: 'corticosteroid_discontinued', is: ['true'] },
        required: true,
      },
    ],
  },
]);

const TEST_RESULTS: readonly ChoiceOption[] = BINARY;

type ResultReq = StimulationTestResultInput & UpdateStimulationTestResultRequest;

/** The fields of one test result. `testTypes` fills the choice of test (TEST_TYPE_LIST). */
export function stimulationResultGroups(testTypes: readonly ChoiceOption[]): SectionGroup[] {
  return groups<ResultReq, StimulationTestResultResponse>([
    {
      fields: [
        { key: 'test_type_id', read: 'test_type_id', label: 'Nghiệm pháp', kind: 'choice', options: testTypes, required: true },
        { key: 'result', read: 'result', label: 'Kết quả', kind: 'choice', options: TEST_RESULTS, required: true },
        {
          key: 'other_trigger_name',
          read: 'other_trigger_name',
          label: 'Tên căn nguyên (chỉ với nghiệm pháp "Căn nguyên khác")',
          kind: 'text',
        },
        { key: 'numeric_threshold', read: 'numeric_threshold', label: 'Ngưỡng (số)', kind: 'decimal' },
        { key: 'text_threshold', read: 'text_threshold', label: 'Ngưỡng (chữ, khi không đo bằng số)', kind: 'text' },
        { key: 'unit', read: 'unit', label: 'Đơn vị của ngưỡng (phut, kg, nm, diem...)', kind: 'text' },
        { key: 'itch_nrs_score', read: 'itch_nrs_score', label: 'Điểm ngứa NRS (0–10)', kind: 'int' },
        { key: 'pain_nrs_score', read: 'pain_nrs_score', label: 'Điểm đau NRS (0–10)', kind: 'int' },
        { key: 'burning_nrs_score', read: 'burning_nrs_score', label: 'Điểm bỏng rát NRS (0–10)', kind: 'int' },
      ],
    },
  ]);
}

export type StimulationResult = {
  id: string;
  data: RecordSection;
  title: string;
  meta: string;
};

export type Stimulation = {
  /** null until the session (the "ngừng thuốc" part) is saved: results need it first. */
  session: RecordSection | null;
  results: StimulationResult[];
};

const RESULT_LABEL: Record<string, string> = { 'Duong tinh': 'Dương tính', 'Am tinh': 'Âm tính' };

function toResult(dto: StimulationTestResultResponse): StimulationResult {
  const threshold =
    dto.numeric_threshold != null ? `${dto.numeric_threshold} ${dto.unit ?? ''}`.trim() : dto.text_threshold ?? undefined;
  return {
    id: String(dto.stimulation_test_result_id ?? ''),
    // The choice keeps ids as text.
    data: { ...dto, test_type_id: dto.test_type_id == null ? null : String(dto.test_type_id) },
    title: dto.test_type_name || dto.other_trigger_name || 'Nghiệm pháp',
    meta: [dto.result ? (RESULT_LABEL[dto.result] ?? dto.result) : undefined, threshold ? `Ngưỡng ${threshold}` : undefined]
      .filter(Boolean)
      .join(' · '),
  };
}

/** Only a MAN exam has stimulation tests. A session the backend has not initialised reads as "none yet". */
export async function getStimulation(recordId: string, examId: string): Promise<Stimulation> {
  try {
    const detail = await examsService.getStimulationTestSession({
      params: { record_id: Number(recordId), exam_id: Number(examId) },
    });
    return { session: detail, results: (detail.results ?? []).map(toResult) };
  } catch (error) {
    // The design answers 1004 (MEDICAL_RECORD_NOT_FOUND) for an exam with no session yet.
    if (isNotFound(error, [])) return { session: null, results: [] };
    throw error;
  }
}

export async function saveStimulationSession(recordId: string, examId: string, body: Record<string, unknown>): Promise<RecordSection> {
  return examsService.upsertStimulationTestSession({
    params: { record_id: Number(recordId), exam_id: Number(examId) },
    body: body as UpsertStimulationTestSessionRequest,
  });
}

function toResultInput(body: Record<string, unknown>): StimulationTestResultInput {
  const input = withoutEmpty(body);
  for (const key of ['itch_nrs_score', 'pain_nrs_score', 'burning_nrs_score']) {
    const score = input[key];
    if (typeof score === 'number' && score > 10) throw new ApiError('Điểm NRS từ 0 đến 10.');
  }
  // One threshold at most, and never without its unit.
  if (input.numeric_threshold !== undefined && input.text_threshold !== undefined) {
    throw new ApiError('Chỉ nhập một loại ngưỡng: số hoặc chữ.');
  }
  if ((input.numeric_threshold !== undefined || input.text_threshold !== undefined) && input.unit === undefined) {
    throw new ApiError('Nhập đơn vị của ngưỡng.');
  }
  // `other_trigger_name` is required by the design for every test; empty text means there is none, and clears a saved one.
  return { ...input, test_type_id: Number(input.test_type_id), other_trigger_name: input.other_trigger_name ?? '' } as StimulationTestResultInput;
}

export async function addStimulationResult(recordId: string, examId: string, body: Record<string, unknown>): Promise<void> {
  await examsService.createStimulationTestResults({
    params: { record_id: Number(recordId), exam_id: Number(examId) },
    body: { items: [toResultInput(body)] },
  });
}

export async function updateStimulationResult(id: string, body: Record<string, unknown>): Promise<void> {
  await examsService.updateStimulationTestResult({
    params: { stimulation_test_result_id: Number(id) },
    body: toResultInput(body),
  });
}

export async function deleteStimulationResult(id: string): Promise<void> {
  await examsService.deleteStimulationTestResult({ params: { stimulation_test_result_id: Number(id) } });
}

// --- D6g Đơn thuốc ------------------------------------------------------------------------------------------------------------

export type PrescriptionStatus = 'DANG_DIEU_TRI' | 'HOAN_THANH' | 'HUY';

export const PRESCRIPTION_STATUSES: { value: PrescriptionStatus; label: string }[] = [
  { value: 'DANG_DIEU_TRI', label: 'Đang điều trị' },
  { value: 'HOAN_THANH', label: 'Hoàn thành' },
  { value: 'HUY', label: 'Huỷ' },
];

export type PrescriptionItem = {
  /** One of the two: a medicine of the catalogue, or a name typed by the doctor. */
  medicineId: string;
  customName: string;
  /** For the list; '' when unknown. */
  medicineName: string;
  dosage: string;
  duration: string;
};

export type Prescription = {
  id: string;
  /** The exam it was written in. */
  examId: string;
  /** 'YYYY-MM-DD', or null. */
  date: string | null;
  status: string;
  notes: string;
  stopNextTime: boolean;
  stopSummary: string;
  items: PrescriptionItem[];
};

function toPrescription(dto: PrescriptionResponse): Prescription {
  return {
    id: String(dto.prescription_id ?? ''),
    examId: String(dto.exam_id ?? ''),
    date: dto.prescribed_date ?? null,
    status: dto.prescription_status ?? '',
    notes: dto.treatment_notes ?? '',
    stopNextTime: dto.stop_medication_next_time === true,
    stopSummary: dto.medications_to_stop_before_follow_up ?? '',
    items: (dto.items ?? []).map((item) => ({
      medicineId: item.medicine_id ?? '',
      customName: item.custom_medicine_name ?? '',
      medicineName: item.medicine_name || item.custom_medicine_name || '',
      dosage: item.dosage ?? '',
      duration: item.duration ?? '',
    })),
  };
}

/** The prescriptions of the record, newest first. The backend refuses the list without a filter (1002), so it gets the record. */
export async function listPrescriptions(recordId: string): Promise<Prescription[]> {
  const list = await prescriptionsService.getPrescriptions({ query: { record_id: Number(recordId) } });
  return (list ?? []).map(toPrescription).sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''));
}

export type PrescriptionInput = {
  status: PrescriptionStatus;
  notes: string;
  stopNextTime: boolean;
  /** Required by the backend when `stopNextTime`, refused otherwise. */
  stopSummary: string;
  items: Pick<PrescriptionItem, 'medicineId' | 'customName' | 'dosage' | 'duration'>[];
};

function toItems(input: PrescriptionInput): PrescriptionItemRequest[] {
  return input.items.map((item) => ({
    ...(item.medicineId ? { medicine_id: item.medicineId } : { custom_medicine_name: item.customName.trim() }),
    dosage: item.dosage.trim(),
    duration: item.duration.trim(),
  }));
}

/** A prescription belongs to one exam of the record (`exam_id`, in the API design since 2026-12-21); the backend refuses one without it. */
export async function createPrescription(recordId: string, examId: string, input: PrescriptionInput): Promise<string> {
  const dto = await prescriptionsService.createPrescription({
    body: {
      record_id: Number(recordId),
      exam_id: Number(examId),
      prescription_status: input.status,
      treatment_notes: input.notes.trim() || undefined,
      stop_medication_next_time: input.stopNextTime,
      medications_to_stop_before_follow_up: input.stopNextTime ? input.stopSummary.trim() : undefined,
      items: toItems(input),
    },
  });
  return String(dto.prescription_id ?? '');
}

/** Sends every field: the items replace the old ones. */
export async function updatePrescription(id: string, input: PrescriptionInput): Promise<void> {
  await prescriptionsService.updatePrescription({
    params: { prescription_id: Number(id) },
    body: {
      prescription_status: input.status,
      treatment_notes: input.notes.trim(),
      stop_medication_next_time: input.stopNextTime,
      medications_to_stop_before_follow_up: input.stopNextTime ? input.stopSummary.trim() : undefined,
      items: toItems(input),
    },
  });
}

// Chỉ dẫn ngừng thuốc trước lần khám sau (STOP_MEDICATION).

export type StopPurpose = 'Test huyet thanh tu than' | 'Test kich thich' | 'Khac';

export const STOP_PURPOSES: { value: StopPurpose; label: string }[] = [
  { value: 'Test huyet thanh tu than', label: 'Test huyết thanh tự thân' },
  { value: 'Test kich thich', label: 'Test kích thích' },
  { value: 'Khac', label: 'Khác' },
];

export type StopInstruction = {
  medication: string;
  /** 'YYYY-MM-DD', or ''. */
  fromDate: string;
  /** Days, as typed; '' when not set. */
  days: string;
  purpose: StopPurpose | '';
  otherPurpose: string;
};

export async function getStopInstructions(prescriptionId: string): Promise<StopInstruction[]> {
  try {
    const dto = await prescriptionsService.getStopMedication({ query: { prescription_id: Number(prescriptionId) } });
    return (dto.instructions ?? []).map((row) => ({
      medication: row.medication_to_stop ?? '',
      fromDate: row.stop_from_date ?? '',
      days: row.duration_off_days == null ? '' : String(row.duration_off_days),
      purpose: STOP_PURPOSES.find((purpose) => purpose.value === row.purpose)?.value ?? '',
      otherPurpose: row.other_purpose_details ?? '',
    }));
  } catch (error) {
    if (isNotFound(error, [])) return [];
    throw error;
  }
}

/** Replaces the instructions of the prescription with these rows (none clears them). */
export async function saveStopInstructions(prescriptionId: string, rows: StopInstruction[]): Promise<void> {
  const instructions: StopInstructionRequest[] = rows.map((row) => ({
    medication_to_stop: row.medication.trim(),
    stop_from_date: row.fromDate || undefined,
    duration_off_days: row.days.trim() === '' ? undefined : Number(row.days),
    purpose: row.purpose || undefined,
    other_purpose_details: row.purpose === 'Khac' ? row.otherPurpose.trim() : undefined,
  }));
  await prescriptionsService.upsertStopMedication({ body: { prescription_id: Number(prescriptionId), instructions } });
}
