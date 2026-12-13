import type { RecordSection, RecordSectionKey, RecordType } from '@/doctor/api/medical-records';
import type {
  AcuteDiagnosisResponse,
  AllergyContextResponse,
  ChronicDiagnosisResponse,
  InfectionStatusResponse,
  PreviousEpisodesResponse,
  SelfHistoryResponse,
  UpsertAcuteDiagnosisRequest,
  UpsertAllergyContextRequest,
  UpsertChronicDiagnosisRequest,
  UpsertInfectionStatusRequest,
  UpsertPreviousEpisodesRequest,
  UpsertSelfHistoryRequest,
} from '@/shared/api/generated/schema';
import * as medicalRecordsService from '@/shared/api/services/medical-records';

// The parts of D4 (tasks 3.4b CAP and 3.4c MAN) described as data: one form component draws any of them.
//
// - Each part is an upsert that REPLACES the whole part: a field that is not sent becomes null. The form therefore always
//   sends every field it shows, and a field hidden by its condition is sent as null.
// - Requests name fields in Vietnamese, responses in English (`key` and `read` below); both are checked against the
//   generated types, so `tsc` fails when the backend renames one.
// - The allowed values come from the backend's services (ChronicDiagnosisServiceImpl, MedicalRecordContextServiceImpl,
//   MedicalRecordServiceImpl). Values the backend does not check are marked ASSUMPTION.

export type FieldKind =
  /** A checkbox in a list of findings: true or false, never empty. */
  | 'flag'
  /** A yes/no question that may stay unanswered. */
  | 'bool'
  | 'choice'
  | 'text'
  /** A whole number >= 0. */
  | 'int'
  /** A number >= 0, decimals allowed. */
  | 'decimal'
  /** An amount and a unit (phút, giờ, ngày), sent as an ISO 8601 duration ("PT2H", "P3D"). */
  | 'duration';

export type ChoiceOption = { value: string; label: string };

type Field<Req, Res> = {
  key: Extract<keyof Req, string>;
  read: Extract<keyof Res, string>;
  label: string;
  kind: FieldKind;
  options?: readonly ChoiceOption[];
  multiline?: boolean;
  /** Shown, and sent, only while another field of the part has one of these values. */
  when?: { key: Extract<keyof Req, string>; is: readonly (string | boolean)[] };
  /** A shown field that must not stay empty (the backend refuses the part otherwise). */
  required?: boolean;
  /** Smallest number allowed for an `int` (default 0). */
  min?: number;
};

export type SectionField = {
  key: string;
  read: string;
  label: string;
  kind: FieldKind;
  options?: readonly ChoiceOption[];
  multiline?: boolean;
  when?: { key: string; is: readonly (string | boolean)[] };
  required?: boolean;
  min?: number;
};

export type SectionGroup = { title?: string; fields: SectionField[] };

type Group<Req, Res> = { title?: string; fields: Field<Req, Res>[] };

/** Checks the field names of a part against its request and response types. */
function groups<Req, Res>(list: Group<Req, Res>[]): SectionGroup[] {
  return list;
}

// "Có / Không / Không rõ" as the self history stores it (VALID_TRI_STATE).
const TRI_STATE: readonly ChoiceOption[] = [
  { value: 'CO', label: 'Có' },
  { value: 'KHONG', label: 'Không' },
  { value: 'KHONG_RO', label: 'Không rõ' },
];

// The kind of earlier reaction (HISTORY_TYPES of the allergy context).
const HISTORY_TYPES: readonly ChoiceOption[] = [
  { value: 'Khong', label: 'Không' },
  { value: 'Phan ve', label: 'Phản vệ' },
  { value: 'Di ung', label: 'Dị ứng' },
];

// ---- CAP ----------------------------------------------------------------------------------------------------------------

const ACUTE_DIAGNOSIS = groups<UpsertAcuteDiagnosisRequest, AcuteDiagnosisResponse>([
  {
    title: 'Chẩn đoán',
    fields: [
      { key: 'cd_soc_phan_ve', read: 'diagnosed_anaphylactic_shock', label: 'Sốc phản vệ', kind: 'flag' },
      { key: 'cd_phan_ve', read: 'diagnosed_anaphylaxis', label: 'Phản vệ', kind: 'flag' },
      { key: 'cd_may_day_cap_nang', read: 'diagnosed_severe_acute_urticaria', label: 'Mày đay cấp nặng', kind: 'flag' },
      {
        key: 'cd_may_day_cap_thong_thuong',
        read: 'diagnosed_common_acute_urticaria',
        label: 'Mày đay cấp thông thường',
        kind: 'flag',
      },
      { key: 'nhap_vien', read: 'hospitalized', label: 'Nhập viện', kind: 'bool' },
    ],
  },
  {
    // ASSUMPTION: the backend does not check these four; they take the self history's "Có / Không / Không rõ".
    title: 'Tiền sử bệnh nền',
    fields: [
      { key: 'tien_su_benh_nen_da', read: 'underlying_skin_disease_history', label: 'Bệnh da', kind: 'choice', options: TRI_STATE },
      {
        key: 'tien_su_benh_nen_ho_hap',
        read: 'underlying_respiratory_disease_history',
        label: 'Bệnh hô hấp',
        kind: 'choice',
        options: TRI_STATE,
      },
      {
        key: 'tien_su_benh_nen_tuan_hoan',
        read: 'underlying_circulatory_disease_history',
        label: 'Bệnh tuần hoàn',
        kind: 'choice',
        options: TRI_STATE,
      },
      {
        key: 'tien_su_benh_tim_mach_ghi_ro',
        read: 'cardiovascular_history_details',
        label: 'Ghi rõ bệnh tim mạch',
        kind: 'text',
        when: { key: 'tien_su_benh_nen_tuan_hoan', is: ['CO'] },
      },
      {
        key: 'tien_su_benh_nen_tieu_hoa',
        read: 'underlying_gastrointestinal_disease_history',
        label: 'Bệnh tiêu hoá',
        kind: 'choice',
        options: TRI_STATE,
      },
      {
        key: 'tien_su_benh_tieu_hoa_man_tinh_ghi_ro',
        read: 'chronic_gastrointestinal_history_details',
        label: 'Ghi rõ bệnh tiêu hoá mạn tính',
        kind: 'text',
        when: { key: 'tien_su_benh_nen_tieu_hoa', is: ['CO'] },
      },
    ],
  },
  {
    title: 'Yếu tố nghi ngờ đợt này',
    fields: [
      { key: 'co_nghi_ngo_dot_nay', read: 'suspected_trigger_this_episode', label: 'Có nghi ngờ yếu tố khởi phát', kind: 'bool' },
      {
        // ASSUMPTION: not checked by the backend; the four groups of the allergy context.
        key: 'nhom_yeu_to_nghi_ngo',
        read: 'suspected_trigger_group',
        label: 'Nhóm yếu tố',
        kind: 'choice',
        options: [
          { value: 'Thuc an', label: 'Thức ăn' },
          { value: 'Thuoc', label: 'Thuốc' },
          { value: 'Con trung', label: 'Côn trùng' },
          { value: 'Khac', label: 'Khác' },
        ],
        when: { key: 'co_nghi_ngo_dot_nay', is: [true] },
      },
      {
        key: 'ten_yeu_to_nghi_ngo',
        read: 'suspected_trigger_name',
        label: 'Tên yếu tố',
        kind: 'text',
        when: { key: 'co_nghi_ngo_dot_nay', is: [true] },
      },
      {
        key: 'thoi_gian_tiep_xuc_den_khoi_phat',
        read: 'exposure_to_onset_duration',
        label: 'Từ lúc tiếp xúc đến khi khởi phát',
        kind: 'duration',
        when: { key: 'co_nghi_ngo_dot_nay', is: [true] },
      },
      { key: 'da_tung_phan_ung_truoc_day', read: 'previous_reaction', label: 'Đã từng phản ứng trước đây', kind: 'bool' },
      {
        key: 'loai_tien_su',
        read: 'history_type',
        label: 'Loại tiền sử',
        kind: 'choice',
        options: HISTORY_TYPES,
        when: { key: 'da_tung_phan_ung_truoc_day', is: [true] },
      },
      {
        key: 'tien_su_phan_ve_ghi_ro',
        read: 'anaphylaxis_history_details',
        label: 'Ghi rõ tiền sử phản vệ',
        kind: 'text',
        when: { key: 'loai_tien_su', is: ['Phan ve'] },
      },
      {
        key: 'tien_su_di_ung_ghi_ro',
        read: 'allergy_history_details',
        label: 'Ghi rõ tiền sử dị ứng',
        kind: 'text',
        when: { key: 'loai_tien_su', is: ['Di ung'] },
      },
    ],
  },
  {
    title: 'Diễn biến',
    fields: [
      { key: 'thoi_gian_keo_dai_tb', read: 'average_duration', label: 'Thời gian kéo dài trung bình', kind: 'duration' },
      { key: 'tuoi_lan_dau_bi_benh', read: 'age_at_first_onset', label: 'Tuổi lần đầu bị bệnh', kind: 'int' },
      {
        key: 'so_lan_may_day_cap_truoc',
        read: 'previous_acute_urticaria_episode_count',
        label: 'Số lần mày đay cấp trước đây',
        kind: 'int',
      },
      { key: 'dot_gan_nhat_cach', read: 'time_since_last_episode', label: 'Đợt gần nhất cách đây', kind: 'duration' },
      { key: 'da_dieu_tri_benh_dot_nay', read: 'treated_for_current_episode', label: 'Đã điều trị đợt này', kind: 'bool' },
      { key: 'benh_phu', read: 'comorbid_conditions', label: 'Bệnh phụ', kind: 'text', multiline: true },
    ],
  },
]);

// ASSUMPTION: the backend stores bare numbers for these durations and intervals; the unit (days) is not written anywhere.
const INFECTION_STATUS = groups<UpsertInfectionStatusRequest, InfectionStatusResponse>([
  {
    title: 'Hô hấp',
    fields: [
      { key: 'cough', read: 'cough', label: 'Ho', kind: 'flag' },
      { key: 'sore_throat', read: 'sore_throat', label: 'Đau họng', kind: 'flag' },
      { key: 'sneezing', read: 'sneezing', label: 'Hắt hơi', kind: 'flag' },
      { key: 'runny_nose', read: 'runny_nose', label: 'Sổ mũi', kind: 'flag' },
      { key: 'respiratory_symptom_duration', read: 'respiratory_symptom_duration', label: 'Thời gian bị (ngày)', kind: 'decimal' },
      {
        key: 'respiratory_symptom_interval',
        read: 'respiratory_symptom_interval',
        label: 'Cách lúc nổi mày đay (ngày)',
        kind: 'decimal',
      },
    ],
  },
  {
    title: 'Tiết niệu',
    fields: [
      { key: 'painful_urination', read: 'painful_urination', label: 'Tiểu rắt', kind: 'flag' },
      { key: 'burning_urination', read: 'burning_urination', label: 'Tiểu buốt', kind: 'flag' },
      { key: 'urinary_symptom_duration', read: 'urinary_symptom_duration', label: 'Thời gian bị (ngày)', kind: 'decimal' },
      { key: 'urinary_symptom_interval', read: 'urinary_symptom_interval', label: 'Cách lúc nổi mày đay (ngày)', kind: 'decimal' },
    ],
  },
  {
    title: 'Da',
    fields: [
      { key: 'acne', read: 'acne', label: 'Mụn', kind: 'flag' },
      { key: 'skin_abscess', read: 'skin_abscess', label: 'Nhọt', kind: 'flag' },
      { key: 'skin_symptom_duration', read: 'skin_symptom_duration', label: 'Thời gian bị (ngày)', kind: 'decimal' },
      { key: 'skin_symptom_interval', read: 'skin_symptom_interval', label: 'Cách lúc nổi mày đay (ngày)', kind: 'decimal' },
    ],
  },
  {
    title: 'Nhiễm trùng khác',
    fields: [
      { key: 'other_infection_details', read: 'other_infection_details', label: 'Ghi rõ', kind: 'text', multiline: true },
      { key: 'other_symptom_duration', read: 'other_symptom_duration', label: 'Thời gian bị (ngày)', kind: 'decimal' },
      { key: 'other_symptom_interval', read: 'other_symptom_interval', label: 'Cách lúc nổi mày đay (ngày)', kind: 'decimal' },
    ],
  },
]);

// ---- MAN ----------------------------------------------------------------------------------------------------------------

const CSU = ['CSU', 'CSU + CIndU'];
const CINDU = ['CIndU', 'CSU + CIndU'];

const CHRONIC_DIAGNOSIS = groups<UpsertChronicDiagnosisRequest, ChronicDiagnosisResponse>([
  {
    fields: [
      {
        key: 'chan_doan_chinh',
        read: 'primary_diagnosis',
        label: 'Chẩn đoán chính',
        kind: 'choice',
        options: [
          { value: 'CSU', label: 'CSU (mày đay mạn tự phát)' },
          { value: 'CIndU', label: 'CIndU (mày đay mạn cảm ứng)' },
          { value: 'CSU + CIndU', label: 'CSU + CIndU' },
          { value: 'Phu mach don thuan', label: 'Phù mạch đơn thuần' },
        ],
      },
      {
        key: 'phan_nhom_csu',
        read: 'csu_subtype',
        label: 'Phân nhóm CSU',
        kind: 'choice',
        options: [
          { value: 'CSU Type I', label: 'CSU Type I' },
          { value: 'CSU Type IIb', label: 'CSU Type IIb' },
          { value: 'Chong lap Type I + Type IIb', label: 'Chồng lấp Type I + Type IIb' },
          { value: 'Khong xac dinh', label: 'Không xác định' },
        ],
        when: { key: 'chan_doan_chinh', is: CSU },
      },
      {
        key: 'bieu_hien_qua_trinh_benh',
        read: 'disease_course_manifestation',
        label: 'Biểu hiện trong quá trình bệnh',
        kind: 'choice',
        options: [
          { value: 'Chi san phu', label: 'Chỉ sẩn phù' },
          { value: 'Chi phu mach', label: 'Chỉ phù mạch' },
          { value: 'San phu + phu mach', label: 'Sẩn phù + phù mạch' },
        ],
      },
    ],
  },
  {
    title: 'Thể cảm ứng',
    fields: [
      { key: 'chung_da_ve_noi', read: 'dermographism', label: 'Chứng da vẽ nổi', kind: 'flag', when: { key: 'chan_doan_chinh', is: CINDU } },
      {
        key: 'may_day_cholinergic',
        read: 'cholinergic_urticaria',
        label: 'Mày đay cholinergic',
        kind: 'flag',
        when: { key: 'chan_doan_chinh', is: CINDU },
      },
      { key: 'may_day_do_lanh', read: 'cold_urticaria', label: 'Mày đay do lạnh', kind: 'flag', when: { key: 'chan_doan_chinh', is: CINDU } },
      {
        key: 'may_day_adrenergic',
        read: 'adrenergic_urticaria',
        label: 'Mày đay adrenergic',
        kind: 'flag',
        when: { key: 'chan_doan_chinh', is: CINDU },
      },
      { key: 'may_day_do_nuoc', read: 'aquagenic_urticaria', label: 'Mày đay do nước', kind: 'flag', when: { key: 'chan_doan_chinh', is: CINDU } },
      {
        key: 'may_day_do_anh_sang',
        read: 'solar_urticaria',
        label: 'Mày đay do ánh sáng',
        kind: 'flag',
        when: { key: 'chan_doan_chinh', is: CINDU },
      },
      {
        key: 'may_day_cam_ung_khac',
        read: 'other_inducible_urticaria',
        label: 'Thể cảm ứng khác',
        kind: 'flag',
        when: { key: 'chan_doan_chinh', is: CINDU },
      },
      {
        key: 'may_day_cam_ung_khac_ghi_ro',
        read: 'other_inducible_urticaria_details',
        label: 'Ghi rõ thể cảm ứng khác',
        kind: 'text',
        when: { key: 'may_day_cam_ung_khac', is: [true] },
        required: true,
      },
    ],
  },
]);

const HOSPITALIZATION: readonly ChoiceOption[] = [
  { value: 'Có', label: 'Có' },
  { value: 'Không', label: 'Không' },
  { value: 'Không rõ', label: 'Không rõ' },
];

const HAD_EPISODES = { key: 'had_similar_previous_episodes', is: [true] } as const;

const PREVIOUS_EPISODES = groups<UpsertPreviousEpisodesRequest, PreviousEpisodesResponse>([
  {
    fields: [
      { key: 'had_similar_previous_episodes', read: 'had_similar_previous_episodes', label: 'Đã từng có đợt tương tự', kind: 'bool' },
      { key: 'age_at_onset', read: 'age_at_onset', label: 'Tuổi khởi phát', kind: 'int', when: HAD_EPISODES },
      { key: 'previous_episode_count', read: 'previous_episode_count', label: 'Số đợt trước đây', kind: 'int', when: HAD_EPISODES },
      { key: 'wheal_manifestation', read: 'wheal_manifestation', label: 'Có sẩn phù', kind: 'flag', when: HAD_EPISODES },
      { key: 'angioedema_manifestation', read: 'angioedema_manifestation', label: 'Có phù mạch', kind: 'flag', when: HAD_EPISODES },
      {
        key: 'other_manifestation_details',
        read: 'other_manifestation_details',
        label: 'Biểu hiện khác',
        kind: 'text',
        when: HAD_EPISODES,
      },
      { key: 'episode_course', read: 'episode_course', label: 'Diễn tiến các đợt', kind: 'text', multiline: true, when: HAD_EPISODES },
      {
        key: 'previous_hospitalization',
        read: 'previous_hospitalization',
        label: 'Từng cấp cứu hoặc nhập viện',
        kind: 'choice',
        options: HOSPITALIZATION,
        when: HAD_EPISODES,
      },
      {
        // The backend refuses a count of 0 with "Có", and any count with "Không rõ".
        key: 'hospitalization_count',
        read: 'hospitalization_count',
        label: 'Số lần nhập viện',
        kind: 'int',
        min: 1,
        when: { key: 'previous_hospitalization', is: ['Có'] },
      },
      {
        // ASSUMPTION: a bare number on the backend; months is a guess.
        key: 'time_since_last_episode',
        read: 'time_since_last_episode',
        label: 'Đợt gần nhất cách đây (tháng)',
        kind: 'int',
        when: HAD_EPISODES,
      },
      {
        key: 'previous_episode_course',
        read: 'previous_episode_course',
        label: 'Diễn biến đợt trước',
        kind: 'text',
        multiline: true,
        when: HAD_EPISODES,
      },
    ],
  },
]);

// ---- CAP and MAN --------------------------------------------------------------------------------------------------------

/** A yes/no history with its "ghi rõ", which the backend requires when yes and refuses otherwise. */
function withDetails<Req, Res>(
  flag: { key: Extract<keyof Req, string>; read: Extract<keyof Res, string>; label: string },
  details: { key: Extract<keyof Req, string>; read: Extract<keyof Res, string> },
): Field<Req, Res>[] {
  return [
    { ...flag, kind: 'bool' },
    { ...details, label: `Ghi rõ ${flag.label.toLowerCase()}`, kind: 'text', when: { key: flag.key, is: [true] }, required: true },
  ];
}

const SELF_HISTORY = groups<UpsertSelfHistoryRequest, SelfHistoryResponse>([
  {
    title: 'Cơ địa',
    fields: [
      { key: 'tien_su_co_dia', read: 'atopic_history', label: 'Tiền sử cơ địa', kind: 'choice', options: TRI_STATE },
      { key: 'co_dia_viem_da_co_dia', read: 'atopic_dermatitis', label: 'Viêm da cơ địa', kind: 'flag', when: { key: 'tien_su_co_dia', is: ['CO'] } },
      { key: 'co_dia_hen', read: 'asthma', label: 'Hen', kind: 'flag', when: { key: 'tien_su_co_dia', is: ['CO'] } },
      {
        key: 'co_dia_viem_mui_di_ung',
        read: 'allergic_rhinitis',
        label: 'Viêm mũi dị ứng',
        kind: 'flag',
        when: { key: 'tien_su_co_dia', is: ['CO'] },
      },
      { key: 'co_dia_khac', read: 'other_atopic_condition', label: 'Cơ địa khác', kind: 'flag', when: { key: 'tien_su_co_dia', is: ['CO'] } },
      {
        key: 'co_dia_khac_ghi_ro',
        read: 'other_atopic_condition_details',
        label: 'Ghi rõ cơ địa khác',
        kind: 'text',
        when: { key: 'co_dia_khac', is: [true] },
      },
    ],
  },
  {
    title: 'Dị ứng',
    fields: [
      { key: 'tien_su_di_ung', read: 'allergy_history', label: 'Tiền sử dị ứng', kind: 'choice', options: TRI_STATE },
      { key: 'di_ung_thuoc', read: 'drug_allergy', label: 'Dị ứng thuốc', kind: 'flag', when: { key: 'tien_su_di_ung', is: ['CO'] } },
      {
        key: 'di_ung_thuoc_ghi_ro',
        read: 'drug_allergy_details',
        label: 'Ghi rõ thuốc',
        kind: 'text',
        when: { key: 'di_ung_thuoc', is: [true] },
      },
      { key: 'di_ung_thuc_an', read: 'food_allergy', label: 'Dị ứng thức ăn', kind: 'flag', when: { key: 'tien_su_di_ung', is: ['CO'] } },
      {
        key: 'di_ung_thuc_an_ghi_ro',
        read: 'food_allergy_details',
        label: 'Ghi rõ thức ăn',
        kind: 'text',
        when: { key: 'di_ung_thuc_an', is: [true] },
      },
      {
        key: 'di_ung_di_nguyen_khac',
        read: 'other_allergen_allergy',
        label: 'Dị nguyên khác',
        kind: 'flag',
        when: { key: 'tien_su_di_ung', is: ['CO'] },
      },
      {
        key: 'di_ung_di_nguyen_khac_ghi_ro',
        read: 'other_allergen_allergy_details',
        label: 'Ghi rõ dị nguyên',
        kind: 'text',
        when: { key: 'di_ung_di_nguyen_khac', is: [true] },
      },
    ],
  },
  {
    title: 'Bệnh khác',
    fields: [
      ...withDetails<UpsertSelfHistoryRequest, SelfHistoryResponse>(
        { key: 'tien_su_tuyen_giap', read: 'thyroid_disease_history', label: 'Bệnh tuyến giáp' },
        { key: 'tien_su_tuyen_giap_ghi_ro', read: 'thyroid_disease_details' },
      ),
      ...withDetails<UpsertSelfHistoryRequest, SelfHistoryResponse>(
        { key: 'tien_su_tu_mien', read: 'autoimmune_disease_history', label: 'Bệnh tự miễn' },
        { key: 'tien_su_tu_mien_ghi_ro', read: 'autoimmune_disease_details' },
      ),
      ...withDetails<UpsertSelfHistoryRequest, SelfHistoryResponse>(
        { key: 'tien_su_phan_ve', read: 'anaphylaxis_history', label: 'Tiền sử phản vệ' },
        { key: 'tien_su_phan_ve_ghi_ro', read: 'anaphylaxis_history_details' },
      ),
      ...withDetails<UpsertSelfHistoryRequest, SelfHistoryResponse>(
        { key: 'tien_su_viem_nhiem_man', read: 'chronic_infection_history', label: 'Viêm nhiễm mạn tính' },
        { key: 'tien_su_viem_nhiem_man_ghi_ro', read: 'chronic_infection_history_details' },
      ),
      ...withDetails<UpsertSelfHistoryRequest, SelfHistoryResponse>(
        { key: 'tien_su_benh_khac', read: 'other_disease_history', label: 'Bệnh khác' },
        { key: 'tien_su_benh_khac_ghi_ro', read: 'other_disease_history_details' },
      ),
    ],
  },
]);

/** One trigger group of the allergy context: the details are required when it reacted before, refused otherwise. */
function triggerGroup(
  title: string,
  keys: {
    suspected: Extract<keyof UpsertAllergyContextRequest, string> & Extract<keyof AllergyContextResponse, string>;
    duration: Extract<keyof UpsertAllergyContextRequest, string> & Extract<keyof AllergyContextResponse, string>;
    reacted: Extract<keyof UpsertAllergyContextRequest, string> & Extract<keyof AllergyContextResponse, string>;
    type: Extract<keyof UpsertAllergyContextRequest, string> & Extract<keyof AllergyContextResponse, string>;
    details: Extract<keyof UpsertAllergyContextRequest, string> & Extract<keyof AllergyContextResponse, string>;
  },
): Group<UpsertAllergyContextRequest, AllergyContextResponse> {
  return {
    title,
    fields: [
      { key: keys.suspected, read: keys.suspected, label: 'Nghi ngờ', kind: 'text' },
      // ASSUMPTION: a bare number on the backend; hours is a guess.
      { key: keys.duration, read: keys.duration, label: 'Từ lúc tiếp xúc đến khi khởi phát (giờ)', kind: 'decimal' },
      { key: keys.reacted, read: keys.reacted, label: 'Đã từng phản ứng', kind: 'bool' },
      { key: keys.type, read: keys.type, label: 'Loại tiền sử', kind: 'choice', options: HISTORY_TYPES, when: { key: keys.reacted, is: [true] } },
      { key: keys.details, read: keys.details, label: 'Ghi rõ', kind: 'text', when: { key: keys.reacted, is: [true] }, required: true },
    ],
  };
}

const ALLERGY_CONTEXT = groups<UpsertAllergyContextRequest, AllergyContextResponse>([
  triggerGroup('Thức ăn', {
    suspected: 'suspected_food',
    duration: 'food_exposure_duration',
    reacted: 'previous_food_reaction',
    type: 'food_history_type',
    details: 'food_history_details',
  }),
  triggerGroup('Thuốc', {
    suspected: 'suspected_medication',
    duration: 'medication_exposure_duration',
    reacted: 'previous_medication_reaction',
    type: 'medication_history_type',
    details: 'medication_history_details',
  }),
  triggerGroup('Côn trùng', {
    suspected: 'suspected_insect',
    duration: 'insect_exposure_duration',
    reacted: 'previous_insect_reaction',
    type: 'insect_history_type',
    details: 'insect_history_details',
  }),
  triggerGroup('Yếu tố khác', {
    suspected: 'other_suspected_trigger',
    duration: 'other_symptom_duration',
    reacted: 'previous_other_trigger_reaction',
    type: 'other_trigger_history_type',
    details: 'other_trigger_history_details',
  }),
]);

/** The fields of a part, for a record of `type` (the diagnosis differs between CAP and MAN). */
export function sectionGroups(section: RecordSectionKey, type: RecordType | null): SectionGroup[] {
  switch (section) {
    case 'diagnosis':
      return type === 'CAP' ? ACUTE_DIAGNOSIS : CHRONIC_DIAGNOSIS;
    case 'infectionStatus':
      return INFECTION_STATUS;
    case 'previousEpisodes':
      return PREVIOUS_EPISODES;
    case 'selfHistory':
      return SELF_HISTORY;
    case 'allergyContext':
      return ALLERGY_CONTEXT;
  }
}

// ---- Draft: what the form holds -----------------------------------------------------------------------------------------

export type DurationUnit = 'M' | 'H' | 'D';
export const DURATION_UNITS: readonly ChoiceOption[] = [
  { value: 'M', label: 'phút' },
  { value: 'H', label: 'giờ' },
  { value: 'D', label: 'ngày' },
];

/**
 * Every value of the form as text, keyed by request field: '' is empty, 'true'/'false' for a flag or yes/no. A duration
 * keeps its amount under its key and its unit under `<key>:unit`.
 */
export type SectionDraft = Record<string, string>;

export const unitKey = (key: string) => `${key}:unit`;

/** "PT2H" -> 2 hours, "PT72H" or "P3D" -> 3 days, "PT90M" -> 90 minutes; null when not a duration. */
export function readDuration(iso: string): { amount: number; unit: DurationUnit } | null {
  const match = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:\.\d+)?)S)?)?$/.exec(iso);
  if (!match) return null;
  const minutes =
    Number(match[1] ?? 0) * 1440 + Number(match[2] ?? 0) * 60 + Number(match[3] ?? 0) + Math.round(Number(match[4] ?? 0) / 60);
  if (minutes > 0 && minutes % 1440 === 0) return { amount: minutes / 1440, unit: 'D' };
  if (minutes % 60 === 0) return { amount: minutes / 60, unit: 'H' };
  return { amount: minutes, unit: 'M' };
}

export function writeDuration(amount: number, unit: DurationUnit): string {
  return unit === 'D' ? `P${amount}D` : `PT${amount}${unit}`;
}

/** The form's starting values: what the backend has for the part, or empty. */
export function toDraft(groupList: SectionGroup[], data: RecordSection | null): SectionDraft {
  const draft: SectionDraft = {};
  for (const field of groupList.flatMap((group) => group.fields)) {
    const value = data?.[field.read];
    if (field.kind === 'duration') {
      const duration = typeof value === 'string' ? readDuration(value) : null;
      draft[field.key] = duration ? String(duration.amount) : '';
      draft[unitKey(field.key)] = duration?.unit ?? 'H';
    } else if (field.kind === 'flag') {
      draft[field.key] = value === true ? 'true' : 'false';
    } else {
      draft[field.key] = value === null || value === undefined ? '' : String(value);
    }
  }
  return draft;
}

/**
 * The fields shown for these values: a field whose condition holds and whose condition field is itself shown (a
 * "ghi rõ" under a hidden checkbox is hidden too). Every list above names a condition field before the fields under it.
 */
export function shownKeys(groupList: SectionGroup[], draft: SectionDraft): Set<string> {
  const shown = new Set<string>();
  for (const field of groupList.flatMap((group) => group.fields)) {
    const when = field.when;
    if (!when || (shown.has(when.key) && when.is.some((expected) => String(expected) === (draft[when.key] ?? '')))) {
      shown.add(field.key);
    }
  }
  return shown;
}

/** The request body of the part (without `record_id`), or the error of each field that cannot be sent. */
export function toBody(
  groupList: SectionGroup[],
  draft: SectionDraft,
): { body: Record<string, unknown>; errors: Record<string, string> } {
  const body: Record<string, unknown> = {};
  const errors: Record<string, string> = {};
  const shown = shownKeys(groupList, draft);
  for (const field of groupList.flatMap((group) => group.fields)) {
    const raw = (draft[field.key] ?? '').trim();
    // The upsert replaces the whole part, so a hidden field is sent as null: the backend clears what it held.
    if (!shown.has(field.key)) {
      body[field.key] = null;
      continue;
    }
    if (raw === '') {
      if (field.required) errors[field.key] = `Cần nhập: ${field.label.toLowerCase()}.`;
      body[field.key] = null;
      continue;
    }
    switch (field.kind) {
      case 'flag':
      case 'bool':
        body[field.key] = raw === 'true';
        break;
      case 'int': {
        const number = Number(raw);
        const min = field.min ?? 0;
        if (Number.isInteger(number) && number >= min) body[field.key] = number;
        else errors[field.key] = `Nhập số nguyên từ ${min} trở lên.`;
        break;
      }
      case 'decimal': {
        const number = Number(raw.replace(',', '.'));
        if (Number.isFinite(number) && number >= 0) body[field.key] = number;
        else errors[field.key] = 'Nhập số từ 0 trở lên, ví dụ 3 hoặc 1,5.';
        break;
      }
      case 'duration': {
        const number = Number(raw);
        const unit = (draft[unitKey(field.key)] ?? 'H') as DurationUnit;
        if (Number.isInteger(number) && number >= 0) body[field.key] = writeDuration(number, unit);
        else errors[field.key] = 'Nhập số nguyên từ 0 trở lên.';
        break;
      }
      default:
        body[field.key] = raw;
    }
  }
  return { body, errors };
}

/**
 * Saves one part with its upsert and returns it as the backend now has it. `body` comes from `toBody`. The diagnosis
 * goes to the acute or chronic upsert by the record's type.
 */
export async function saveSection(
  recordId: string,
  section: RecordSectionKey,
  type: RecordType | null,
  body: Record<string, unknown>,
): Promise<RecordSection> {
  const record_id = Number(recordId);
  // The body is built from the field lists above, whose names `tsc` checks against these request types.
  switch (section) {
    case 'diagnosis':
      return type === 'CAP'
        ? medicalRecordsService.upsertAcuteDiagnosis({ body: { ...(body as UpsertAcuteDiagnosisRequest), record_id } })
        : medicalRecordsService.upsertChronicDiagnosis({ body: { ...(body as UpsertChronicDiagnosisRequest), record_id } });
    case 'infectionStatus':
      return medicalRecordsService.upsertInfectionStatus({ body: { ...(body as UpsertInfectionStatusRequest), record_id } });
    case 'previousEpisodes':
      return medicalRecordsService.upsertPreviousEpisodes({ body: { ...(body as UpsertPreviousEpisodesRequest), record_id } });
    case 'selfHistory':
      // Not `upsertSelfHistory_1`: that is a duplicate path of the backend.
      return medicalRecordsService.upsertSelfHistory({ body: { ...(body as UpsertSelfHistoryRequest), record_id } });
    case 'allergyContext':
      return medicalRecordsService.upsertAllergyContext({ body: { ...(body as UpsertAllergyContextRequest), record_id } });
  }
}
