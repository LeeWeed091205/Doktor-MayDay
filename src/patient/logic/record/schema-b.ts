import { getSavedDraft } from '@/patient/api/intake';
import { MANIFESTATION_ID } from '@/patient/logic/record/flow';
import type { Question, QuestionRow, Step } from '@/patient/logic/record/types';

// Words, order and tags are those of BN-B1, B2, B5, B7 and B8. The id of a question never changes: it is the key of the stored answer.

/** BN-B7: allergy to a drug or food. ASSUMPTION: any allergy or anaphylaxis recorded in Bước 3 counts as "Có", "none" as "Không". */
function intakeAllergy(): 'yes' | 'no' | undefined {
  const history = getSavedDraft()?.allergyHistory;
  if (history === undefined) {
    return undefined;
  }
  return history === 'none' ? 'no' : 'yes';
}

/** BN-B7: anaphylaxis. ASSUMPTION: only the "anaphylaxis" answer of Bước 3 counts as "Có"; "allergy" and "none" as "Không". */
function intakeAnaphylaxis(): 'yes' | 'no' | undefined {
  const history = getSavedDraft()?.allergyHistory;
  if (history === undefined) {
    return undefined;
  }
  return history === 'anaphylaxis' ? 'yes' : 'no';
}

function allergySource(): string {
  const agent = getSavedDraft()?.allergyAgent.trim();
  return `Đã lấy từ Bước 3${agent ? `: ${agent}` : ''}`;
}

const SELF_HISTORY_ROWS: QuestionRow[] = [
  { id: 'atopy', label: 'Bệnh lý cơ địa — viêm da cơ địa, hen, viêm mũi dị ứng' },
  { id: 'allergy', label: 'Tiền sử dị ứng thuốc / thức ăn', fromStep3: allergySource, prefill: intakeAllergy },
  {
    id: 'anaphylaxis',
    label: 'Đã từng bị phản vệ',
    fromStep3: 'Đã lấy từ Bước 3 — chỉ cần xác nhận',
    prefill: intakeAnaphylaxis,
  },
  { id: 'thyroid', label: 'Bệnh lý tuyến giáp' },
  { id: 'autoimmune', label: 'Bệnh tự miễn' },
  { id: 'chronicInfection', label: 'Viêm nhiễm mạn tính' },
  { id: 'other', label: 'Bệnh lý khác' },
];

const previousEpisodes: Question = {
  id: 'B5.previous',
  kind: 'triState',
  label: 'Trước đợt này, bạn từng bị đợt tương tự chưa?',
  source: 'SUY LUẬN',
};

// The two boxes of B.5 only make sense after "Có".
const hadPrevious = (answers: Record<string, unknown>) => answers[previousEpisodes.id] === 'yes';

/** Nhánh B, B.1, B.2, B.5, B.7 and B.8. */
export const schemaB: Step[] = [
  {
    branch: 'B',
    section: 'B1',
    title: 'B.1 CHẨN ĐOÁN TRƯỚC ĐÓ',
    gap: 18,
    questions: [
      {
        id: 'B1.dx1',
        kind: 'text',
        label: 'Trước khi đến đây, bạn đã được chẩn đoán bệnh gì ở nơi khác chưa?',
        source: 'BA MẠN · A2',
        // ASSUMPTION: the design shows this box filled in; the empty hint is ours.
        placeholder: 'Ví dụ: tên bệnh, nơi khám, thời điểm khám…',
      },
      {
        id: 'B1.dx2',
        kind: 'text',
        label: 'Khi đăng ký khám hôm nay, bạn có được thông báo chẩn đoán ban đầu không?',
        placeholder: 'Nếu có, ghi lại đúng như bạn được thông báo…',
        note: { text: 'Không nhớ rõ thì để trống — bác sĩ sẽ đối chiếu lại từ hệ thống.' },
      },
    ],
  },
  {
    branch: 'B',
    section: 'B2',
    title: 'B.2 THỜI GIAN & BIỂU HIỆN',
    gap: 18,
    questions: [
      {
        id: 'B2.weeks',
        kind: 'number',
        variant: 'stepper',
        label: 'Bạn bắt đầu có biểu hiện từ bao nhiêu tuần trước?',
        source: 'BA MẠN 2.1',
        unit: 'tuần',
      },
      {
        // B.3 and B.4 depend on this answer (`flow.ts`): the three values are papule, angio and both.
        id: MANIFESTATION_ID,
        kind: 'single',
        label: 'Trong suốt thời gian bị bệnh, bạn có biểu hiện nào?',
        rowGap: 10,
        options: [
          { value: 'papule', label: 'Chỉ nổi sẩn phù', hint: 'Mẩn đỏ, ngứa, mất trong 24 giờ' },
          { value: 'angio', label: 'Chỉ phù mạch', hint: 'Sưng mặt, môi, mí mắt, tay chân' },
          { value: 'both', label: 'Cả sẩn phù và phù mạch' },
        ],
      },
      {
        id: 'B2.bothNote',
        kind: 'notice',
        label: '',
        note: { text: 'Bạn chọn “cả hai” → app hiện tiếp cả mục B.3 và B.4.', tone: 'success' },
        // ASSUMPTION: the design draws this note with "Cả hai" chosen, so it shows only then.
        visibleWhen: (answers) => answers[MANIFESTATION_ID] === 'both',
      },
    ],
  },
  {
    branch: 'B',
    section: 'B5',
    title: 'B.5 CÁC ĐỢT TRƯỚC ĐÂY',
    gap: 14,
    questions: [
      previousEpisodes,
      {
        id: 'B5.history',
        kind: 'group',
        label: '',
        visibleWhen: hadPrevious,
        children: {
          all: [
            { id: 'B5.onsetAge', kind: 'number', variant: 'tile', label: 'TUỔI KHỞI PHÁT', unit: 'tuổi' },
            { id: 'B5.count', kind: 'number', variant: 'tile', label: 'SỐ ĐỢT TRƯỚC', unit: 'đợt' },
          ],
        },
      },
      {
        id: 'B5.course',
        kind: 'single',
        label: 'Bệnh của bạn diễn tiến kiểu nào?',
        labelStyle: 'subtitle',
        options: [
          { value: 'continuous', label: 'Gần như liên tục, hiếm khi hết hẳn' },
          { value: 'episodic', label: 'Từng đợt, giữa các đợt hết hoàn toàn' },
        ],
      },
      {
        id: 'B5.emergency',
        kind: 'triState',
        label: 'Đã từng cấp cứu / nhập viện vì bệnh này?',
        labelStyle: 'subtitle',
        options: [
          { value: 'yes', label: 'Có' },
          { value: 'no', label: 'Không' },
        ],
        children: {
          yes: [{ id: 'B5.emergencyCount', kind: 'number', variant: 'beside', label: 'Số lần cấp cứu / nhập viện', unit: 'lần' }],
        },
      },
    ],
  },
  {
    branch: 'B',
    section: 'B7',
    title: 'B.7 TIỀN SỬ BẢN THÂN',
    gap: 12,
    questions: [
      {
        id: 'B7.history',
        kind: 'triStateTable',
        label: 'Chọn Có / Không / Không rõ cho từng mục.',
        labelStyle: 'plain',
        rows: SELF_HISTORY_ROWS,
      },
    ],
  },
  {
    branch: 'B',
    section: 'B8',
    title: 'B.8 TIỀN SỬ GIA ĐÌNH',
    gap: 18,
    questions: [
      {
        id: 'B8.family',
        kind: 'triState',
        label: 'Trong gia đình có ai từng mắc mày đay mạn, bệnh tự miễn, hoặc bệnh cơ địa?',
        source: 'BA MẠN',
        children: {
          yes: [{ id: 'B8.people', kind: 'people', label: 'GHI RÕ TỪNG NGƯỜI', labelStyle: 'caption' }],
        },
      },
    ],
  },
];
