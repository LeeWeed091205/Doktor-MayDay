import type { Question, QuestionOption, Step } from '@/patient/logic/record/types';

// Values of B9a.use under which "VÌ SAO KHÔNG ĐỀU?" opens.
const IRREGULAR = 'irregular';
const STOPPED = 'stopped';

// BN-B6 words the answers "ĐÁP ỨNG" of a drug differently from BN-A7.
const DRUG_RESPONSE: QuestionOption[] = [
  { value: 'full', label: 'Hết hẳn' },
  { value: 'partial', label: 'Đỡ một phần' },
  { value: 'none', label: 'Không đỡ' },
];

// Shown under "Có dùng nhưng không đều đặn" and "Đã tự dừng thuốc giữa chừng" (BN-B9a).
const WHY: Question = {
  id: 'B9a.why',
  kind: 'multi',
  variant: 'chips',
  label: 'VÌ SAO KHÔNG ĐỀU? (CHỌN NHIỀU)',
  labelStyle: 'caption',
  headGap: 10,
  options: [
    { value: 'forgot', label: 'Quên uống' },
    { value: 'reduced', label: 'Thấy đỡ nên tự giảm' },
    { value: 'sideEffect', label: 'Tác dụng phụ' },
    { value: 'noEffect', label: 'Dùng mà không đỡ' },
    { value: 'unavailable', label: 'Không mua được' },
    { value: 'other', label: 'Khác' },
  ],
};

/** Nhánh B, B.6 (drugs taken before the visit), B.9 (adherence and response, two screens) and B.10 (photos, `record/photos.tsx`). */
export const schemaB69: Step[] = [
  {
    branch: 'B',
    section: 'B6',
    title: 'B.6 THUỐC ĐÃ DÙNG',
    gap: 12,
    questions: [
      {
        id: 'B6.treated',
        kind: 'triState',
        label: 'Bạn đã tự điều trị hoặc được điều trị chưa?',
        source: 'SUY LUẬN',
        children: {
          yes: [{ id: 'B6.meds', kind: 'meds', variant: 'collapsible', label: '', unit: 'tuần', options: DRUG_RESPONSE }],
        },
      },
    ],
  },
  {
    branch: 'B',
    section: 'B9',
    page: 1,
    title: 'B.9 TUÂN THỦ ĐIỀU TRỊ',
    gap: 14,
    questions: [
      {
        id: 'B9a.use',
        kind: 'single',
        label: 'Từ lần khám trước, bạn dùng thuốc thế nào?',
        source: 'MỚI',
        options: [
          { value: 'regular', label: 'Dùng đều đặn đúng như đơn' },
          { value: IRREGULAR, label: 'Có dùng nhưng không đều đặn' },
          { value: STOPPED, label: 'Đã tự dừng thuốc giữa chừng' },
          { value: 'none', label: 'Lần trước không được kê thuốc' },
        ],
        children: { [IRREGULAR]: [WHY], [STOPPED]: [WHY] },
      },
      {
        id: 'B9a.note',
        kind: 'notice',
        label: '',
        note: {
          text: 'Trả lời thật giúp bác sĩ điều chỉnh phác đồ đúng — không ai đánh giá bạn.',
          tone: 'peach',
          illustration: 'doctorChat',
        },
      },
    ],
  },
  {
    branch: 'B',
    section: 'B9',
    page: 2,
    title: 'B.9 TÁC DỤNG PHỤ & ĐÁP ỨNG',
    gap: 14,
    questions: [
      {
        id: 'B9b.side',
        kind: 'triState',
        label: 'Bạn có gặp tác dụng phụ nào không?',
        source: 'MỚI',
        options: [
          { value: 'yes', label: 'Có' },
          { value: 'no', label: 'Không' },
        ],
      },
      {
        id: 'B9b.sideKinds',
        kind: 'multi',
        variant: 'chips',
        label: '',
        visibleWhen: (answers) => answers['B9b.side'] === 'yes',
        options: [
          { value: 'drowsy', label: 'Buồn ngủ' },
          { value: 'dryMouth', label: 'Khô miệng' },
          { value: 'headache', label: 'Đau đầu' },
          { value: 'weightGain', label: 'Tăng cân' },
          { value: 'other', label: 'Khác (ghi rõ)' },
        ],
        // ASSUMPTION: the design draws no field for "Khác (ghi rõ)"; one line like the other "(ghi rõ)" fields of the record.
        children: {
          other: [{ id: 'B9b.otherNote', kind: 'text', variant: 'line', label: '', placeholder: 'Ghi rõ tác dụng phụ' }],
        },
      },
      {
        id: 'B9b.response',
        kind: 'single',
        variant: 'chips',
        label: 'Bạn tự đánh giá mức đáp ứng với phác đồ hiện tại?',
        options: [
          { value: 'resolved', label: 'Hết hẳn triệu chứng' },
          { value: 'much', label: 'Đỡ nhiều' },
          { value: 'partial', label: 'Đỡ một phần' },
          { value: 'none', label: 'Không đỡ' },
          { value: 'worse', label: 'Nặng hơn trước' },
        ],
      },
      {
        id: 'B9b.ask',
        kind: 'text',
        label: 'Bạn muốn hỏi bác sĩ điều gì trước buổi khám?',
        labelSuffix: '(không bắt buộc)',
        labelStyle: 'subtitle',
        // ASSUMPTION: the design draws a filled sample; this hint is ours.
        placeholder: 'Ví dụ: Tôi có thể giảm liều khi đã đỡ không?',
      },
    ],
  },
];
