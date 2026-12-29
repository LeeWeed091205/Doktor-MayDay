import type { RecordSection, RecordType } from '@/doctor/api/medical-records';
import type { ChoiceOption, SectionField, SectionGroup } from '@/doctor/api/record-sections';
import { ApiError } from '@/shared/api/client';
import type {
  AcuteExamFindingsResponse,
  AddVitalSignsRequest,
  ChronicExamFindingsResponse,
  LesionDetailItemRequest,
  LesionDetailResponse,
  UpdateLesionDetailRequest,
  UpsertAcuteExamFindingsRequest,
  UpsertChronicExamFindingsRequest,
  VitalSignsResponse,
} from '@/shared/api/generated/schema';
import * as examsService from '@/shared/api/services/exams';

// The parts D6a–D6c of an exam (task 3.6): clinical findings, vital signs and lesion details. Backend only, like exams.ts.
//
// The findings and the lesion details are drawn by the D4 form (`SectionForm`) from field lists, as record-sections.ts
// does for the record. Unlike the record's parts, these upserts and updates only change the fields that are sent: a
// field sent as null (empty, or hidden by its condition) keeps the value the backend has.

type Field<Req, Res> = Omit<SectionField, 'key' | 'read' | 'when'> & {
  key: Extract<keyof Req, string>;
  read: Extract<keyof Res, string>;
  when?: { key: Extract<keyof Req, string>; is: readonly (string | boolean)[] };
};

type Group<Req, Res> = { title?: string; fields: Field<Req, Res>[] };

/** Checks the field names against the request and response types, so `tsc` fails when the backend renames one. */
function groups<Req, Res>(list: Group<Req, Res>[]): SectionGroup[] {
  return list;
}

// --- D6a Khám lâm sàng ----------------------------------------------------------------------------------------------------

const ACUTE_FINDINGS = groups<UpsertAcuteExamFindingsRequest, AcuteExamFindingsResponse>([
  {
    title: 'Sẩn phù',
    fields: [
      { key: 'co_san_phu', read: 'has_wheals', label: 'Có sẩn phù', kind: 'bool' },
      { key: 'co_anh_san_phu', read: 'has_wheal_photos', label: 'Có chụp ảnh sẩn phù', kind: 'bool' },
    ],
  },
  {
    title: 'Triệu chứng',
    fields: [
      { key: 'trieu_chung_da_ghi_ro', read: 'skin_symptoms', label: 'Da, niêm mạc', kind: 'text', multiline: true },
      { key: 'trieu_chung_ho_hap_ghi_ro', read: 'respiratory_symptoms', label: 'Hô hấp', kind: 'text', multiline: true },
      {
        key: 'respiratory_symptoms_vs_usual',
        read: 'respiratory_symptoms_vs_usual',
        label: 'Hô hấp so với thường ngày',
        kind: 'text',
      },
      { key: 'trieu_chung_tuan_hoan_ghi_ro', read: 'cardiovascular_symptoms', label: 'Tuần hoàn', kind: 'text', multiline: true },
      {
        key: 'cardiovascular_symptoms_vs_usual',
        read: 'cardiovascular_symptoms_vs_usual',
        label: 'Tuần hoàn so với thường ngày',
        kind: 'text',
      },
      { key: 'trieu_chung_tieu_hoa_ghi_ro', read: 'gastrointestinal_symptoms', label: 'Tiêu hoá', kind: 'text', multiline: true },
      {
        key: 'gastrointestinal_symptoms_vs_usual',
        read: 'gastrointestinal_symptoms_vs_usual',
        label: 'Tiêu hoá so với thường ngày',
        kind: 'text',
      },
      { key: 'so_lan_non', read: 'vomiting_count', label: 'Số lần nôn', kind: 'int' },
    ],
  },
]);

const CHRONIC_FINDINGS = groups<UpsertChronicExamFindingsRequest, ChronicExamFindingsResponse>([
  {
    title: 'Sẩn phù',
    fields: [
      { key: 'hien_tai_co_san_phu', read: 'currently_has_wheals', label: 'Hiện tại có sẩn phù', kind: 'bool' },
      { key: 'uu_the_ngau_nhien', read: 'spontaneous_urticaria_predominant', label: 'Ưu thế mày đay tự phát', kind: 'bool' },
      {
        key: 'spontaneous_urticaria_duration_weeks',
        read: 'spontaneous_urticaria_duration_weeks',
        label: 'Thời gian mày đay tự phát (tuần)',
        kind: 'decimal',
      },
      { key: 'inducible_urticaria_predominant', read: 'inducible_urticaria_predominant', label: 'Ưu thế mày đay cảm ứng', kind: 'bool' },
      {
        key: 'inducible_urticaria_duration_weeks',
        read: 'inducible_urticaria_duration_weeks',
        label: 'Thời gian mày đay cảm ứng (tuần)',
        kind: 'decimal',
      },
      { key: 'equivalent_urticaria_pattern', read: 'equivalent_urticaria_pattern', label: 'Tự phát và cảm ứng tương đương', kind: 'bool' },
      { key: 'urticaria_pattern_unknown', read: 'urticaria_pattern_unknown', label: 'Không rõ thể ưu thế', kind: 'bool' },
      { key: 'wheal_locations', read: 'wheal_locations', label: 'Vị trí sẩn phù', kind: 'text', multiline: true },
      { key: 'wheal_exacerbating_factors', read: 'wheal_exacerbating_factors', label: 'Yếu tố làm nặng', kind: 'text', multiline: true },
      { key: 'wheal_occurrence_context', read: 'wheal_occurrence_context', label: 'Hoàn cảnh xuất hiện', kind: 'text', multiline: true },
      { key: 'occurrence_interval', read: 'occurrence_interval', label: 'Khoảng cách giữa các lần xuất hiện', kind: 'text' },
    ],
  },
  {
    title: 'Phù mạch',
    fields: [
      { key: 'trong_dot_co_phu_mach', read: 'angioedema_during_episode', label: 'Trong đợt có phù mạch', kind: 'bool' },
      { key: 'hien_tai_co_phu_mach', read: 'currently_has_angioedema', label: 'Hiện tại có phù mạch', kind: 'bool' },
      { key: 'angioedema_within_last_week', read: 'angioedema_within_last_week', label: 'Có phù mạch trong tuần qua', kind: 'bool' },
      { key: 'angioedema_episode_count', read: 'angioedema_episode_count', label: 'Số đợt phù mạch trong giai đoạn này', kind: 'int' },
      {
        key: 'severe_angioedema_hospitalization_count',
        read: 'severe_angioedema_hospitalization_count',
        label: 'Số lần phù mạch nặng phải nhập viện',
        kind: 'int',
      },
      {
        key: 'thoi_gian_ton_tai_phu_mach',
        read: 'angioedema_duration_without_medication',
        label: 'Thời gian tồn tại khi không dùng thuốc',
        kind: 'text',
      },
      {
        key: 'angioedema_duration_with_medication',
        read: 'angioedema_duration_with_medication',
        label: 'Thời gian tồn tại khi có dùng thuốc',
        kind: 'text',
      },
      { key: 'angioedema_side', read: 'angioedema_side', label: 'Bên phù mạch', kind: 'text' },
      {
        key: 'onset_order_relative_to_wheals',
        read: 'onset_order_relative_to_wheals',
        label: 'Thứ tự xuất hiện so với sẩn phù',
        kind: 'text',
      },
      {
        key: 'angioedema_occurrence_context',
        read: 'angioedema_occurrence_context',
        label: 'Hoàn cảnh xuất hiện phù mạch',
        kind: 'text',
        multiline: true,
      },
    ],
  },
  {
    title: 'Vị trí phù',
    fields: [
      { key: 'phu_vi_tri_mat', read: 'eyelid_swelling', label: 'Mí mắt', kind: 'flag' },
      { key: 'other_facial_swelling', read: 'other_facial_swelling', label: 'Vùng khác của mặt', kind: 'flag' },
      { key: 'phu_vi_tri_moi', read: 'lip_swelling', label: 'Môi', kind: 'flag' },
      { key: 'phu_vi_tri_luoi', read: 'tongue_swelling', label: 'Lưỡi', kind: 'flag' },
      { key: 'phu_vi_tri_thanh_quan', read: 'laryngeal_swelling', label: 'Thanh quản', kind: 'flag' },
      { key: 'hand_swelling', read: 'hand_swelling', label: 'Bàn tay', kind: 'flag' },
      { key: 'foot_swelling', read: 'foot_swelling', label: 'Bàn chân', kind: 'flag' },
      { key: 'phu_vi_tri_bo_phan_sinh_duc', read: 'genital_swelling', label: 'Bộ phận sinh dục', kind: 'flag' },
      { key: 'phu_vi_tri_khac', read: 'swelling_at_other_sites', label: 'Vị trí khác', kind: 'flag' },
      {
        key: 'phu_vi_tri_khac_ghi_ro',
        read: 'other_swelling_site_details',
        label: 'Ghi rõ vị trí khác',
        kind: 'text',
        // The backend refuses "vị trí khác" without its description.
        when: { key: 'phu_vi_tri_khac', is: ['true'] },
        required: true,
      },
    ],
  },
  {
    title: 'Đánh giá',
    fields: [
      { key: 'diem_aas7', read: 'aas7_score', label: 'Điểm AAS7 (0–105)', kind: 'int' },
      { key: 'other_organ_abnormalities', read: 'other_organ_abnormalities', label: 'Bất thường cơ quan khác', kind: 'bool' },
      {
        key: 'other_organ_abnormality_details',
        read: 'other_organ_abnormality_details',
        label: 'Ghi rõ bất thường',
        kind: 'text',
        multiline: true,
        when: { key: 'other_organ_abnormalities', is: ['true'] },
      },
      { key: 'chan_doan_tai_kham', read: 'follow_up_diagnosis', label: 'Chẩn đoán tái khám', kind: 'text', multiline: true },
    ],
  },
]);

/** The fields of D6a for the record's type: CAP (cấp) or MAN (mạn). */
export function findingsGroups(type: RecordType | null): SectionGroup[] {
  return type === 'MAN' ? CHRONIC_FINDINGS : ACUTE_FINDINGS;
}

/** The AAS7 limit the backend checks; the form only knows "0 or more". */
const AAS7_MAX = 105;

/** Saves D6a with the upsert of the exam's type and returns the findings as the backend now has them. */
export async function saveFindings(
  examId: string,
  type: RecordType | null,
  body: Record<string, unknown>,
): Promise<RecordSection> {
  if (type === 'MAN') {
    if (typeof body.diem_aas7 === 'number' && body.diem_aas7 > AAS7_MAX) {
      throw new ApiError(`Điểm AAS7 từ 0 đến ${AAS7_MAX}.`);
    }
    return examsService.upsertChronicExamFindings({ body: { ...(body as UpsertChronicExamFindingsRequest), exam_id: examId } });
  }
  return examsService.upsertAcuteExamFindings({ body: { ...(body as UpsertAcuteExamFindingsRequest), exam_id: examId } });
}

// --- D6b Sinh tồn ---------------------------------------------------------------------------------------------------------

export type VitalSigns = {
  id: string;
  /** ISO moment, or ''. */
  measuredAt: string;
  doctorName: string;
  consciousness: string;
  temperature: number | null;
  heartRate: number | null;
  systolic: number | null;
  diastolic: number | null;
  respiratoryRate: number | null;
  spo2: number | null;
};

function toVitalSigns(dto: VitalSignsResponse): VitalSigns {
  return {
    id: String(dto.vital_sign_id ?? ''),
    measuredAt: dto.measured_at ?? dto.created_at ?? '',
    doctorName: dto.doctor?.doctor_name ?? '',
    consciousness: dto.consciousness_level ?? '',
    temperature: dto.temperature ?? null,
    heartRate: dto.heart_rate ?? null,
    systolic: dto.systolic_blood_pressure ?? null,
    diastolic: dto.diastolic_blood_pressure ?? null,
    respiratoryRate: dto.respiratory_rate ?? null,
    spo2: dto.oxygen_saturation ?? null,
  };
}

/** Every measurement of the exam, newest first. */
export async function listVitalSigns(examId: string): Promise<VitalSigns[]> {
  const list = await examsService.getListVitalSigns({ query: { exam_id: examId } });
  return (list ?? []).map(toVitalSigns).sort((a, b) => b.measuredAt.localeCompare(a.measuredAt));
}

export type NewVitalSigns = {
  /** ISO moment. */
  measuredAt: string;
  consciousness?: string;
  temperature?: number;
  heartRate?: number;
  systolic?: number;
  diastolic?: number;
  respiratoryRate?: number;
  spo2?: number;
};

export async function addVitalSigns(examId: string, input: NewVitalSigns): Promise<void> {
  const body: AddVitalSignsRequest = {
    exam_id: examId,
    thoi_diem_do: input.measuredAt,
    consciousness_level: input.consciousness,
    temperature: input.temperature,
    mach_lan_phut: input.heartRate,
    huyet_ap_tam_thu: input.systolic,
    huyet_ap_tam_truong: input.diastolic,
    nhip_tho_lan_phut: input.respiratoryRate,
    spo2_phan_tram: input.spo2,
  };
  await examsService.addVitalSigns({ body });
}

// --- D6c Chi tiết tổn thương ------------------------------------------------------------------------------------------------

export type LesionDetail = {
  id: string;
  /** The backend keeps CAP and MAN lesion details apart; an update or a delete names the type. */
  type: RecordType;
  /** The detail as the backend returns it, read by the form through the `read` names below. */
  data: RecordSection;
  /** One line for the list: where, what and how big. */
  title: string;
  meta: string;
};

/** Field names a lesion form sends. The CAP create and update name the largest size differently; see `toItem`. */
type LesionReq = LesionDetailItemRequest & UpdateLesionDetailRequest;

const ACUTE_LESION = groups<LesionReq, LesionDetailResponse>([
  {
    fields: [
      { key: 'vi_tri_ton_thuong', read: 'location', label: 'Vị trí', kind: 'text', required: true },
      { key: 'mo_ta_chi_tiet', read: 'special_location_details', label: 'Vị trí đặc biệt (ghi rõ)', kind: 'text' },
      { key: 'loai_ton_thuong', read: 'lesion_type', label: 'Dạng tổn thương', kind: 'text' },
      { key: 'mau_sac', read: 'other_lesion_type', label: 'Dạng tổn thương khác', kind: 'text' },
      { key: 'maximum_size_mm', read: 'maximum_size_mm', label: 'Kích thước lớn nhất (mm)', kind: 'decimal' },
      { key: 'minimum_size_mm', read: 'minimum_size_mm', label: 'Kích thước nhỏ nhất (mm)', kind: 'decimal' },
      { key: 'uniform_size_mm', read: 'uniform_size_mm', label: 'Kích thước đồng đều (mm)', kind: 'decimal' },
      { key: 'size_type', read: 'size_type', label: 'Loại kích thước', kind: 'text' },
      { key: 'thoi_gian_ton_tai_gio', read: 'average_duration', label: 'Thời gian tồn tại trung bình (giờ)', kind: 'decimal' },
      { key: 'progression', read: 'progression', label: 'Diễn biến', kind: 'text', multiline: true },
      { key: 'wheal_count', read: 'wheal_count', label: 'Số lượng sẩn phù', kind: 'int' },
      { key: 'associated_angioedema', read: 'associated_angioedema', label: 'Kèm phù mạch', kind: 'bool' },
    ],
  },
]);

/** MAN fields. `characteristics` fills the choice of wheal characteristic (WHEAL_LIST). */
function chronicLesion(characteristics: readonly ChoiceOption[]): SectionGroup[] {
  return groups<LesionReq, LesionDetailResponse>([
    {
      fields: [
        { key: 'vi_tri_ghi_nhan', read: 'location', label: 'Vị trí', kind: 'text', required: true },
        { key: 'loai_ton_thuong', read: 'lesion_type', label: 'Dạng tổn thương', kind: 'text' },
        ...(characteristics.length > 0
          ? [
              {
                key: 'ma_dac_diem_san_phu' as const,
                read: 'wheal_characteristic_id' as const,
                label: 'Đặc điểm sẩn phù',
                kind: 'choice' as const,
                options: characteristics,
              },
            ]
          : []),
        { key: 'size', read: 'size', label: 'Kích thước (mm)', kind: 'decimal' },
        { key: 'duration', read: 'duration', label: 'Thời gian tồn tại (giờ)', kind: 'decimal' },
        { key: 'quantity', read: 'quantity', label: 'Số lượng', kind: 'int' },
        { key: 'medication_status', read: 'medication_status', label: 'Tình trạng dùng thuốc', kind: 'text' },
        { key: 'measured_at', read: 'measured_at', label: 'Thời điểm ghi nhận (25/12/2026 08:30)', kind: 'text' },
      ],
    },
  ]);
}

export function lesionGroups(type: RecordType | null, characteristics: readonly ChoiceOption[]): SectionGroup[] {
  return type === 'MAN' ? chronicLesion(characteristics) : ACUTE_LESION;
}

function joinParts(parts: (string | number | null | undefined)[]): string {
  return parts.filter((part) => part !== null && part !== undefined && part !== '').join(' · ');
}

function toLesionDetail(dto: LesionDetailResponse, fallbackType: RecordType): LesionDetail {
  const type: RecordType = dto.record_type === 'MAN' || dto.record_type === 'CAP' ? dto.record_type : fallbackType;
  const size = type === 'MAN' ? dto.size : dto.maximum_size_mm;
  return {
    id: String(dto.lesion_detail_id ?? ''),
    type,
    data: dto as RecordSection,
    title: dto.location || 'Chưa ghi vị trí',
    meta: joinParts([
      dto.lesion_type,
      type === 'MAN' ? dto.wheal_characteristic_name : dto.other_lesion_type,
      size != null ? `${size} mm` : undefined,
      type === 'MAN' ? (dto.quantity != null ? `${dto.quantity} tổn thương` : undefined) : dto.wheal_count != null ? `${dto.wheal_count} sẩn phù` : undefined,
    ]),
  };
}

export async function listLesionDetails(examId: string, type: RecordType | null): Promise<LesionDetail[]> {
  const list = await examsService.getListLesionDetails({ query: { exam_id: examId } });
  return (list ?? []).map((dto) => toLesionDetail(dto, type ?? 'CAP'));
}

/**
 * The body of a lesion form for the backend. A MAN time is typed "DD/MM/YYYY HH:mm" and sent as ISO; a CAP update
 * names the largest size `kich_thuoc_mm` where the create takes `maximum_size_mm`.
 */
function toItem(body: Record<string, unknown>, parseMoment: (text: string) => string | null, forUpdate: boolean) {
  const item: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(body)) {
    if (value !== null && value !== undefined) item[key] = value;
  }
  if (typeof item.measured_at === 'string') {
    const iso = parseMoment(item.measured_at);
    if (!iso) throw new ApiError('Thời điểm ghi nhận theo dạng 25/12/2026 08:30.');
    if (Date.parse(iso) > Date.now() + 60_000) throw new ApiError('Thời điểm ghi nhận không được ở tương lai.');
    item.measured_at = iso;
  }
  if (forUpdate && item.maximum_size_mm !== undefined) {
    item.kich_thuoc_mm = item.maximum_size_mm;
    delete item.maximum_size_mm;
  }
  return item;
}

export async function addLesionDetail(
  examId: string,
  body: Record<string, unknown>,
  parseMoment: (text: string) => string | null,
): Promise<void> {
  const item = toItem(body, parseMoment, false) as LesionDetailItemRequest;
  await examsService.addLesionDetailsBulk({ body: { exam_id: examId, items: [item] } });
}

/** Uses the `...ByType` paths: the ones without the type are an old alias. */
export async function updateLesionDetail(
  detail: LesionDetail,
  body: Record<string, unknown>,
  parseMoment: (text: string) => string | null,
): Promise<void> {
  const item = toItem(body, parseMoment, true) as UpdateLesionDetailRequest;
  await examsService.updateLesionDetailByType({ params: { record_type: detail.type, lesion_detail_id: detail.id }, body: item });
}

export async function deleteLesionDetail(detail: LesionDetail): Promise<void> {
  await examsService.deleteLesionDetailByType({ params: { record_type: detail.type, lesion_detail_id: detail.id } });
}
