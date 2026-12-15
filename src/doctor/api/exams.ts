import { File } from 'expo-file-system';

import * as examsService from '@/shared/api/services/exams';
import * as mediaService from '@/shared/api/services/media';
import * as prescriptionsService from '@/shared/api/services/prescriptions';

// Read side of D5 (exams of a record), D6 (one exam), D6g (prescriptions) and D8 (files). Creating an exam or a prescription
// is blocked by the backend today (`POST /exams` and `POST /prescriptions` fail), so these screens only read.

export type ExamSummary = {
  id: string;
  visitNumber: number | null;
  /** 'YYYY-MM-DD'. */
  date: string;
  doctor: string;
  clinic: string;
  summary: string;
};

export type VitalSigns = {
  consciousness: string;
  temperature: number | null;
  heartRate: number | null;
  bloodPressure: string;
  respiratoryRate: number | null;
  oxygenSaturation: number | null;
};

export type LabLine = { label: string; value: string };

export type ExamDetail = ExamSummary & {
  hasFever: boolean | null;
  feverTemperature: number | null;
  followUpDate: string;
  nextVisitPlan: string;
  instructions: string;
  vitals: VitalSigns | null;
  labs: LabLine[];
  lesionCount: number;
};

export type PrescriptionItem = { name: string; dosage: string; duration: string };

export type PrescriptionInfo = {
  id: string;
  /** 'YYYY-MM-DD'. */
  date: string;
  status: string;
  notes: string;
  stopNote: string;
  items: PrescriptionItem[];
};

export type RecordFile = {
  id: string;
  name: string;
  description: string;
  purpose: string;
  format: string;
  sizeLabel: string;
  isImage: boolean;
  /** Short-lived storage link (about 15 minutes): read it fresh before showing the picture. */
  url: string;
  createdAt: string;
};

const num = (value: unknown): number | null => (typeof value === 'number' && Number.isFinite(value) ? value : null);
const str = (value: unknown): string => (typeof value === 'string' ? value : '');

function asList(data: unknown): Record<string, unknown>[] {
  if (Array.isArray(data)) return data as Record<string, unknown>[];
  const content = (data as { content?: unknown } | null)?.content;
  return Array.isArray(content) ? (content as Record<string, unknown>[]) : [];
}

function toSummary(dto: Record<string, unknown>): ExamSummary {
  const doctor = dto.doctor as { doctor_name?: string } | undefined;
  const clinic = dto.clinic as { clinic_name?: string } | undefined;
  return {
    id: String(dto.exam_id),
    visitNumber: num(dto.visit_number),
    date: str(dto.exam_date),
    doctor: doctor?.doctor_name ?? '',
    clinic: clinic?.clinic_name ?? '',
    summary: str(dto.visit_summary),
  };
}

/** D5: the exams of a record, newest first. */
export async function listExams(recordId: string): Promise<ExamSummary[]> {
  const data = await examsService.getListExams({ query: { record_id: Number(recordId) } });
  return asList(data)
    .map(toSummary)
    .sort((a, b) => b.date.localeCompare(a.date) || (b.visitNumber ?? 0) - (a.visitNumber ?? 0));
}

const RESULT_LABEL: Record<string, string> = { 'Duong tinh': 'Dương tính', 'Am tinh': 'Âm tính', 'Chua lam': 'Chưa làm' };

/** The lab fields the backend filled in, as label and value (fields it left empty are not listed). */
function labLines(dto: Record<string, unknown>): LabLine[] {
  const numbers: [string, string, string][] = [
    ['wbc', 'WBC', ''],
    ['crp', 'CRP', ' mg/L'],
    ['total_ige', 'IgE toàn phần', ''],
    ['eosinophils', 'Bạch cầu ái toan', ''],
    ['basophils', 'Bạch cầu ái kiềm', ''],
    ['lymphocytes', 'Lympho', ''],
    ['neutrophils', 'Neutro', ''],
    ['platelets', 'Tiểu cầu', ''],
    ['acute_tryptase', 'Tryptase cấp', ''],
    ['baseline_tryptase', 'Tryptase nền', ''],
    ['anti_tpo', 'Anti-TPO', ''],
    ['tsh', 'TSH', ''],
    ['ft4', 'FT4', ''],
    ['ft3', 'FT3', ''],
    ['asst_wheal_diameter_mm', 'ASST (đường kính sẩn)', ' mm'],
  ];
  const results: [string, string][] = [
    ['autologous_serum_skin_test_result', 'Test huyết thanh tự thân'],
    ['anti_tpo_ige_result', 'IgE kháng TPO'],
    ['basophil_activation_test_result', 'BAT'],
    ['anti_il24_ige_result', 'IgE kháng IL-24'],
    ['ana_hep2_result', 'ANA Hep-2'],
  ];
  const lines: LabLine[] = [];
  for (const [key, label, unit] of numbers) {
    const value = num(dto[key]);
    if (value !== null) lines.push({ label, value: `${value}${unit}` });
  }
  for (const [key, label] of results) {
    const value = str(dto[key]);
    if (value) lines.push({ label, value: RESULT_LABEL[value] ?? value });
  }
  const ultrasound = str(dto.thyroid_ultrasound);
  if (ultrasound) lines.push({ label: 'Siêu âm tuyến giáp', value: ultrasound });
  const other = str(dto.other_tests);
  if (other) lines.push({ label: 'Xét nghiệm khác', value: other });
  return lines;
}

/** D6: one exam with its vital signs, lab results and lesion count. The parts the backend has none of are left empty. */
export async function getExamDetail(examId: string): Promise<ExamDetail> {
  const id = Number(examId);
  const [exam, vitals, labs, lesions] = await Promise.all([
    examsService.getExamDetails({ params: { exam_id: id } }),
    examsService.getListVitalSigns({ query: { exam_id: examId } }).catch(() => []),
    examsService.getLabResults({ query: { exam_id: id } }).catch(() => null),
    examsService.getListLesionDetails({ query: { exam_id: examId } }).catch(() => []),
  ]);

  const dto = exam as unknown as Record<string, unknown>;
  const vital = (Array.isArray(vitals) ? vitals[0] : vitals) as Record<string, unknown> | undefined;
  const systolic = num(vital?.systolic_blood_pressure);
  const diastolic = num(vital?.diastolic_blood_pressure);

  return {
    ...toSummary(dto),
    hasFever: typeof dto.has_fever === 'boolean' ? dto.has_fever : null,
    feverTemperature: num(dto.fever_temperature_c),
    followUpDate: str(dto.follow_up_date),
    nextVisitPlan: str(dto.next_visit_plan),
    instructions: str(dto.instructions),
    vitals: vital
      ? {
          consciousness: str(vital.consciousness_level),
          temperature: num(vital.temperature) === null ? null : Math.round((num(vital.temperature) as number) * 10) / 10,
          heartRate: num(vital.heart_rate),
          bloodPressure: systolic !== null && diastolic !== null ? `${systolic}/${diastolic}` : '',
          respiratoryRate: num(vital.respiratory_rate),
          oxygenSaturation: num(vital.oxygen_saturation),
        }
      : null,
    labs: labs ? labLines(labs as unknown as Record<string, unknown>) : [],
    lesionCount: Array.isArray(lesions) ? lesions.length : 0,
  };
}

const PRESCRIPTION_STATUS: Record<string, string> = {
  DANG_DIEU_TRI: 'Đang điều trị',
  HOAN_THANH: 'Hoàn thành',
  HUY: 'Đã huỷ',
};

/** D6g: the prescriptions of a record. The backend does not tie one to an exam (BE bug), so they hang off the record. */
export async function listPrescriptions(recordId: string): Promise<PrescriptionInfo[]> {
  const data = await prescriptionsService.getPrescriptions({ query: { record_id: Number(recordId) } });
  return asList(data)
    .map((dto) => {
      const status = str(dto.prescription_status);
      const items = Array.isArray(dto.items) ? (dto.items as Record<string, unknown>[]) : [];
      return {
        id: String(dto.prescription_id),
        date: str(dto.prescribed_date),
        status: PRESCRIPTION_STATUS[status] ?? status,
        notes: str(dto.treatment_notes),
        stopNote: dto.stop_medication_next_time === true ? str(dto.medications_to_stop_before_follow_up) || 'Ngừng thuốc trước lần khám sau' : '',
        items: items.map((item) => ({
          name: str(item.medicine_name) || str(item.custom_medicine_name),
          dosage: str(item.dosage),
          duration: str(item.duration),
        })),
      };
    })
    .sort((a, b) => b.date.localeCompare(a.date));
}

const PURPOSE_LABEL: Record<string, string> = {
  ANH_TON_THUONG: 'Ảnh tổn thương',
  LESION_PHOTO: 'Ảnh tổn thương',
  LAB_RESULT: 'Kết quả xét nghiệm',
  OTHER: 'Khác',
};

/** What a doctor can mark a new file as. The backend keeps the purpose as free text (up to 100 characters). */
export const FILE_PURPOSES = [
  { value: 'LESION_PHOTO', label: 'Ảnh tổn thương' },
  { value: 'LAB_RESULT', label: 'Kết quả xét nghiệm' },
  { value: 'OTHER', label: 'Khác' },
] as const;

export type NewFile = {
  recordId: string;
  /** `file://` uri from the image picker. */
  uri: string;
  fileName?: string;
  mimeType?: string;
  purpose: string;
  description?: string;
};

/**
 * MEDIA_CREATE_ATTACHMENT: attaches a picked picture to the record (a doctor may attach to any record, a patient only to
 * their own). The app's fetch cannot send React Native's `{ uri, name, type }` part, so the part carries `bytes()` read
 * with expo-file-system, as the patient app does.
 */
export async function uploadFile(input: NewFile): Promise<void> {
  const form = new FormData();
  const file = new File(input.uri);
  form.append('file', {
    name: input.fileName || file.name || 'tep.jpg',
    type: input.mimeType || 'image/jpeg',
    bytes: () => file.bytes(),
  } as unknown as Blob);
  await mediaService.createAttachment({
    query: {
      record_id: input.recordId,
      purpose_category: input.purpose,
      file_description: input.description?.trim() || undefined,
    },
    body: form,
  });
}

function sizeLabel(bytes: number | null): string {
  if (bytes === null) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** D8: the files attached to a record, newest first. */
export async function listFiles(recordId: string): Promise<RecordFile[]> {
  const data = await mediaService.getAttachments({ query: { record_id: recordId } });
  return asList(data)
    .map((dto) => {
      const purpose = str(dto.purpose_category);
      return {
        id: String(dto.attachment_id),
        name: str(dto.original_file_name),
        description: str(dto.file_description),
        purpose: PURPOSE_LABEL[purpose] ?? purpose,
        format: str(dto.file_format).toUpperCase(),
        sizeLabel: sizeLabel(num(dto.file_size_bytes)),
        // The backend sends 'IMAGE' for a new upload and a MIME type ('image/jpeg') for older rows.
        isImage: /^image(\/|$)/i.test(str(dto.media_type)),
        url: str(dto.file_url),
        createdAt: str(dto.created_at),
      };
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
