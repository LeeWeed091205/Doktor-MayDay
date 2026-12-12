import type { Answers, Question, QuestionOption, Step } from '@/patient/logic/record/types';

// Words, order and tags are those of BN-B3a to B3d and BN-B4a to B4c. The id of a question never changes: it is the key of the stored
// answer. Whether B.3 and B.4 are in the flow at all is decided in `flow.ts` (by B.2); each screen of a section is one `Step` with its `page`.

const MULTI_HINT = 'Có thể chọn nhiều';
const WHEAL_SOURCE = 'BA MẠN 2.2';

/** A one-line field under a chosen "(ghi rõ)" answer, with no label of its own. ASSUMPTION: the design shows B3d's filled with an example; the hint is ours. */
function specify(id: string, placeholder: string): Question {
  return { id, kind: 'text', variant: 'line', label: '', placeholder };
}

/** BN-B3b: one of the 10 pills of "CÓ YẾU TỐ KÍCH THÍCH". */
function trigger(value: string, label: string): QuestionOption {
  return { value, label, group: 'CÓ YẾU TỐ KÍCH THÍCH' };
}

/** BN-B3b asks "Cái nào xảy ra thường xuyên hơn?" only when the wheals come both at random and with a trigger. */
function randomAndTrigger(answers: Answers): boolean {
  const context = answers['B3b.context'];
  const chosen = Array.isArray(context) ? (context as unknown[]) : [];
  return chosen.includes('random') && chosen.some((item) => item !== 'random');
}

/** BN-B4c: the order of the two signs and the gap between them make sense only when B.2 says "both". */
function hasBoth(answers: Answers): boolean {
  return answers['B2.manifestation'] === 'both';
}

const DURATION_NO_MED: QuestionOption[] = [
  { value: 'lt1h', label: '<1h' },
  { value: '1to6h', label: '1–6h' },
  { value: '6to12h', label: '6–12h' },
  { value: '12to24h', label: '12–24h' },
  { value: '24to48h', label: '24–48h' },
  { value: '48to72h', label: '48–72h' },
  { value: 'gt72h', label: '>72h' },
];

const DURATION_WITH_MED: QuestionOption[] = [
  { value: 'lt1h', label: '<1h' },
  { value: '1to6h', label: '1–6h' },
  { value: '6to12h', label: '6–12h' },
  { value: '12to24h', label: '12–24h' },
  { value: '24to48h', label: '24–48h' },
  { value: 'gt48h', label: '>48h' },
];

/** Nhánh B, B.3 (wheals, 4 screens) and B.4 (angioedema, 3 screens). */
export const schemaB34: Step[] = [
  {
    branch: 'B',
    section: 'B3',
    page: 1,
    title: 'B.3 SẨN PHÙ · 1/4',
    gap: 14,
    questions: [
      {
        id: 'B3a.current',
        kind: 'triState',
        label: 'Hiện tại bạn có đang bị nổi sẩn phù không?',
        source: WHEAL_SOURCE,
        options: [
          { value: 'yes', label: 'Có' },
          { value: 'no', label: 'Không' },
        ],
      },
      { id: 'B3a.photo', kind: 'photoReuse', label: 'Chụp ảnh vùng da đang bị sẩn phù?' },
      {
        id: 'B3a.where',
        kind: 'single',
        label: 'Sẩn phù xuất hiện ở đâu trên cơ thể?',
        options: [
          { value: 'everywhere', label: 'Khắp cơ thể, không cố định' },
          { value: 'specific', label: 'Một vài vị trí đặc biệt (ghi rõ)' },
          { value: 'unknown', label: 'Không rõ / không để ý' },
        ],
        children: { specific: [specify('B3a.whereNote', 'Ghi rõ vị trí…')] },
      },
    ],
  },
  {
    branch: 'B',
    section: 'B3',
    page: 2,
    title: 'B.3 SẨN PHÙ · 2/4',
    gap: 14,
    questions: [
      {
        id: 'B3b.context',
        kind: 'multi',
        label: 'Sẩn phù thường xuất hiện trong hoàn cảnh nào?',
        source: WHEAL_SOURCE,
        options: [
          { value: 'random', label: 'Ngẫu nhiên, không rõ nguyên nhân' },
          trigger('scratch', 'Gãi, chà xát'),
          trigger('heat', 'Nước nóng, thể dục, ăn cay'),
          trigger('pressure', 'Tì đè, đồ chật'),
          trigger('cold', 'Tiếp xúc lạnh'),
          trigger('warm', 'Tiếp xúc nóng'),
          trigger('vibration', 'Rung, lắc'),
          trigger('sun', 'Ra nắng'),
          trigger('water', 'Tiếp xúc nước'),
          trigger('object', 'Vật cụ thể (ghi rõ)'),
          trigger('other', 'Khác (ghi rõ)'),
        ],
        children: {
          object: [specify('B3b.objectNote', 'Ghi rõ vật cụ thể…')],
          other: [specify('B3b.otherNote', 'Ghi rõ hoàn cảnh khác…')],
        },
      },
      {
        id: 'B3b.compare',
        kind: 'chips',
        label: 'Cái nào xảy ra thường xuyên hơn?',
        labelStyle: 'subtitle',
        headGap: 10,
        source: 'SUY LUẬN',
        sourceInline: true,
        options: [
          { value: 'random', label: 'Ngẫu nhiên' },
          { value: 'trigger', label: 'Kích thích' },
          { value: 'equal', label: 'Tương đương' },
        ],
        visibleWhen: randomAndTrigger,
      },
    ],
  },
  {
    branch: 'B',
    section: 'B3',
    page: 3,
    title: 'B.3 SẨN PHÙ · 3/4',
    gap: 12,
    questions: [
      {
        id: 'B3c.forms',
        kind: 'lesionForms',
        label: 'Nốt sẩn của bạn trông thế nào?',
        source: WHEAL_SOURCE,
        extraTag: 'Ma trận',
      },
    ],
  },
  {
    branch: 'B',
    section: 'B3',
    page: 4,
    title: 'B.3 SẨN PHÙ · 4/4',
    gap: 14,
    questions: [
      {
        // ASSUMPTION: the design says "Chờ chốt: chọn 1 hay nhiều" and draws several answers, so this is a multiple choice. The
        // design's grey "Chờ chốt" tag is a note for the team and is not drawn.
        id: 'B3d.worse',
        kind: 'multi',
        label: 'Điều gì khiến sẩn phù của bạn nặng hơn?',
        hint: MULTI_HINT,
        source: WHEAL_SOURCE,
        exclusive: ['none'],
        tightChildren: true,
        options: [
          { value: 'none', label: 'Không nhận thấy yếu tố nào' },
          { value: 'stress', label: 'Căng thẳng, stress' },
          { value: 'period', label: 'Trong kỳ kinh nguyệt' },
          { value: 'infection', label: 'Khi bị nhiễm trùng' },
          { value: 'nsaids', label: 'Khi dùng thuốc giảm đau kháng viêm (NSAIDs)' },
          { value: 'food', label: 'Sau khi ăn thức ăn nào đó (ghi rõ)' },
          { value: 'drug', label: 'Sau khi dùng thuốc khác (ghi rõ)' },
          { value: 'other', label: 'Yếu tố khác (ghi rõ)' },
        ],
        children: {
          food: [specify('B3d.foodNote', 'Ghi rõ thức ăn…')],
          drug: [specify('B3d.drugNote', 'Ghi rõ thuốc…')],
          other: [specify('B3d.otherNote', 'Ghi rõ yếu tố khác…')],
        },
      },
    ],
  },
  {
    branch: 'B',
    section: 'B4',
    page: 1,
    title: 'B.4 PHÙ MẠCH · 1/3',
    gap: 18,
    questions: [
      {
        id: 'B4a.context',
        kind: 'multi',
        label: 'Phù mạch xuất hiện trong hoàn cảnh nào?',
        hint: MULTI_HINT,
        source: 'SUY LUẬN',
        options: [
          { value: 'random', label: 'Ngẫu nhiên' },
          { value: 'pressure', label: 'Sau áp lực, tì đè — đứng lâu, bê nặng, đồ chật' },
          { value: 'wakeUp', label: 'Sau khi ngủ dậy' },
          { value: 'cold', label: 'Sau khi tiếp xúc lạnh' },
          { value: 'nsaids', label: 'NSAIDs (giảm đau kháng viêm)', group: 'SAU KHI DÙNG THUỐC' },
          { value: 'ace', label: 'Ức chế men chuyển', group: 'SAU KHI DÙNG THUỐC' },
          { value: 'opioids', label: 'Opioids', group: 'SAU KHI DÙNG THUỐC' },
          { value: 'otherDrug', label: 'Thuốc khác (ghi rõ)', group: 'SAU KHI DÙNG THUỐC' },
        ],
        children: { otherDrug: [specify('B4a.otherDrugNote', 'Ghi rõ thuốc…')] },
      },
    ],
  },
  {
    branch: 'B',
    section: 'B4',
    page: 2,
    title: 'B.4 PHÙ MẠCH · 2/3',
    gap: 14,
    questions: [
      {
        id: 'B4b.sites',
        kind: 'multi',
        variant: 'chips',
        label: 'Bạn bị sưng ở vị trí nào?',
        hint: MULTI_HINT,
        options: [
          { value: 'lips', label: 'Môi' },
          { value: 'eyelids', label: 'Mí mắt' },
          { value: 'tongue', label: 'Lưỡi' },
          { value: 'face', label: 'Vùng khác trên mặt' },
          { value: 'throat', label: 'Họng – thanh quản', danger: true },
          { value: 'hands', label: 'Bàn tay' },
          { value: 'feet', label: 'Bàn chân' },
          { value: 'genitals', label: 'Bộ phận sinh dục' },
        ],
        // BN-B4b draws the box with the words only.
        dangerNotice: {
          title: 'Họng – thanh quản là vị trí nguy hiểm.',
          text: 'Nếu đang khó thở hoặc khó nuốt, gọi cấp cứu ngay.',
          plain: true,
        },
      },
      {
        id: 'B4b.side',
        kind: 'chips',
        label: '',
        columns: 2,
        options: [
          { value: 'one', label: 'Một bên' },
          { value: 'both', label: 'Hai bên' },
        ],
      },
      {
        id: 'B4b.counts',
        kind: 'group',
        label: 'Từ đầu đợt bệnh này, bạn bị sưng bao nhiêu lần?',
        children: {
          all: [
            { id: 'B4b.total', kind: 'number', variant: 'tile', label: 'TỔNG SỐ LẦN', unit: 'lần' },
            { id: 'B4b.hospital', kind: 'number', variant: 'tile', label: 'PHẢI ĐẾN VIỆN', unit: 'lần' },
          ],
        },
      },
    ],
  },
  {
    branch: 'B',
    section: 'B4',
    page: 3,
    title: 'B.4 PHÙ MẠCH · 3/3',
    gap: 14,
    questions: [
      { id: 'B4c.title', kind: 'notice', label: 'Mỗi lần sưng kéo dài bao lâu?' },
      {
        id: 'B4c.noMed',
        kind: 'single',
        variant: 'chips',
        label: 'KHI KHÔNG DÙNG THUỐC',
        labelStyle: 'caption',
        headGap: 8,
        options: DURATION_NO_MED,
      },
      {
        id: 'B4c.withMed',
        kind: 'single',
        variant: 'chips',
        label: 'KHI CÓ DÙNG THUỐC',
        labelStyle: 'caption',
        headGap: 8,
        options: DURATION_WITH_MED,
      },
      {
        id: 'B4c.first',
        kind: 'chips',
        label: 'Cái nào xuất hiện trước?',
        labelStyle: 'subtitle',
        headGap: 10,
        options: [
          { value: 'papule', label: 'Sẩn phù' },
          { value: 'angio', label: 'Phù mạch' },
          { value: 'same', label: 'Đồng thời' },
        ],
        visibleWhen: hasBoth,
      },
      {
        id: 'B4c.gap',
        kind: 'chips',
        label: 'Cách nhau bao lâu?',
        labelStyle: 'small',
        chipFontSize: 13,
        // The design keeps this pair 10 apart, not the step's 14.
        nudge: -4,
        options: [
          { value: 'within3m', label: 'Trong 3 tháng' },
          { value: '4to12m', label: '4–12 tháng' },
          { value: 'over1y', label: 'Trên 1 năm' },
        ],
        visibleWhen: hasBoth,
      },
    ],
  },
];
