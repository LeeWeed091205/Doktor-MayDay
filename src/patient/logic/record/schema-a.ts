import { getSavedDraft } from '@/patient/api/intake';
import type { Question, QuestionOption, Step } from '@/patient/logic/record/types';

// Words, order and tags are those of BN-A1 to BN-A9. The id of a question never changes: it is the key of the stored answer.

const NO_ANSWER = 'none';
const MULTI_HINT = 'Có thể chọn nhiều';

/** The intake photos the record reuses (BN-A2): read when the question is drawn, so a late upload still shows. */
function hasIntakePhotos(): boolean {
  return (getSavedDraft()?.photos ?? []).some((photo) => photo.status !== 'failed');
}

/** BN-A8: allergy and anaphylaxis were asked in Bước 3 of the intake, so the record does not ask them again. */
function hasIntakeAllergy(): boolean {
  return getSavedDraft()?.allergyHistory !== undefined;
}

function allergyNotice(): string {
  const agent = getSavedDraft()?.allergyAgent.trim();
  return `Tiền sử dị ứng${agent ? ` (${agent})` : ''} và phản vệ đã lấy từ Bước 3 — không hỏi lại.`;
}

const COMPARE_OPTIONS: QuestionOption[] = [
  { value: 'new', label: 'Mới xuất hiện' },
  { value: 'worse', label: 'Tăng nặng' },
  { value: 'same', label: 'Không thay đổi' },
];

/** "SO VỚI THƯỜNG NGÀY": the third tier of A.2, A.4 and A.5. */
function compare(id: string): Question {
  return {
    id,
    kind: 'chips',
    label: 'SO VỚI THƯỜNG NGÀY',
    labelStyle: 'caption',
    options: COMPARE_OPTIONS,
  };
}

export const schemaA: Step[] = [
  {
    branch: 'A',
    section: 'A1',
    title: 'A.1 THỜI GIAN DIỄN BIẾN',
    gap: 18,
    questions: [
      {
        id: 'A1.onset',
        kind: 'dateChips',
        label: 'Đợt này xuất hiện từ khi nào?',
        source: 'BA CẤP 2.1',
        options: [
          { value: 'today', label: 'Hôm nay' },
          { value: '2d', label: '2 ngày trước' },
          { value: '1w', label: '1 tuần' },
          { value: '2to3w', label: '2–3 tuần' },
          { value: '4to6w', label: '4–6 tuần' },
        ],
        note: {
          text: 'Mốc thời gian này quyết định app xếp bạn vào nhánh cấp hay mạn — hãy nhớ lại càng chính xác càng tốt.',
        },
      },
    ],
  },
  {
    branch: 'A',
    section: 'A2',
    title: 'A.2 DA',
    gap: 16,
    questions: [
      {
        id: 'A2.skin',
        kind: 'multi',
        label: 'Đợt này bạn đang có biểu hiện nào ở da?',
        hint: MULTI_HINT,
        source: 'BA CẤP',
        exclusive: [NO_ANSWER],
        options: [
          { value: 'wheals', label: 'Sẩn phù lan rộng' },
          { value: 'angioedema', label: 'Phù mạch (sưng nề)' },
          { value: 'flushing', label: 'Đỏ bừng da' },
          { value: NO_ANSWER, label: 'Không có' },
        ],
      },
      compare('A2.compare'),
      { id: 'A2.photos', kind: 'photos', label: '', visibleWhen: hasIntakePhotos },
    ],
  },
  {
    branch: 'A',
    section: 'A3',
    title: 'A.3 HÔ HẤP',
    gap: 14,
    questions: [
      {
        id: 'A3.symptoms',
        kind: 'multi',
        label: 'Bạn có triệu chứng hô hấp nào không?',
        hint: MULTI_HINT,
        options: [
          { value: 'wheeze', label: 'Thở khò khè' },
          { value: 'stridor', label: 'Tiếng rít thanh quản', danger: true },
          { value: 'dyspnea', label: 'Khó thở', danger: true },
          { value: 'choking', label: 'Nghẹn họng', danger: true },
        ],
        dangerNotice: {
          title: 'Bạn vừa chọn triệu chứng hô hấp.',
          text: 'Nếu đang khó thở, hãy gọi cấp cứu ngay.',
        },
      },
      {
        id: 'A3.history',
        kind: 'multi',
        variant: 'chips',
        label: 'TIỀN SỬ BỆNH HÔ HẤP',
        labelStyle: 'caption',
        exclusive: [NO_ANSWER],
        options: [
          { value: 'asthma', label: 'Hen phế quản' },
          { value: 'copd', label: 'COPD' },
          { value: 'rhinitis', label: 'Viêm mũi dị ứng' },
          { value: NO_ANSWER, label: 'Không có' },
        ],
      },
    ],
  },
  {
    branch: 'A',
    section: 'A4',
    title: 'A.4 TUẦN HOÀN',
    gap: 18,
    questions: [
      {
        id: 'A4.symptoms',
        kind: 'multi',
        label: 'Bạn có bị ngất hoặc chóng mặt trong đợt này không?',
        hint: MULTI_HINT,
        source: 'BA CẤP',
        exclusive: [NO_ANSWER],
        options: [
          { value: 'fainting', label: 'Ngất' },
          { value: 'dizziness', label: 'Chóng mặt' },
          { value: NO_ANSWER, label: 'Không có' },
        ],
      },
      {
        id: 'A4.cardio',
        kind: 'text',
        variant: 'line',
        label: 'Bạn có bệnh tim mạch hoặc từng ngất/choáng tái diễn trước đây không?',
        labelStyle: 'subtitle',
        placeholder: 'Ghi rõ nếu có, để trống nếu không',
      },
      compare('A4.compare'),
    ],
  },
  {
    branch: 'A',
    section: 'A5',
    title: 'A.5 TIÊU HOÁ',
    gap: 18,
    questions: [
      {
        id: 'A5.symptoms',
        kind: 'multi',
        label: 'Bạn có triệu chứng tiêu hoá nào sau đây không?',
        hint: MULTI_HINT,
        source: 'BA CẤP',
        exclusive: [NO_ANSWER],
        options: [
          { value: 'vomiting', label: 'Nôn' },
          { value: 'cramps', label: 'Đau bụng quặn thắt' },
          { value: NO_ANSWER, label: 'Không có' },
        ],
        children: {
          vomiting: [{ id: 'A5.vomitCount', kind: 'number', variant: 'inline', label: 'Số lần nôn', unit: 'lần' }],
        },
      },
      {
        id: 'A5.chronic',
        kind: 'text',
        variant: 'line',
        label: 'Bạn có bệnh tiêu hoá mạn tính nào không?',
        labelStyle: 'subtitle',
        placeholder: 'Ví dụ: viêm dạ dày, H.pylori…',
      },
      compare('A5.compare'),
    ],
  },
  {
    branch: 'A',
    section: 'A6',
    title: 'A.6 NHIỄM TRÙNG',
    gap: 12,
    questions: [
      {
        id: 'A6.signs',
        kind: 'grid',
        label: 'Các dấu hiệu này xảy ra khi nào so với lúc nổi mày đay?',
        source: 'BA CẤP',
        options: [
          { value: 'cold', label: 'Ho, hắt hơi, đau họng, sổ mũi' },
          { value: 'urinary', label: 'Tiểu buốt hoặc tiểu rắt' },
          { value: 'acne', label: 'Mụn hoặc nhọt' },
        ],
        addLabel: 'Dấu hiệu nhiễm trùng khác',
      },
    ],
  },
  {
    branch: 'A',
    section: 'A7',
    title: 'A.7 ĐIỀU TRỊ',
    gap: 12,
    questions: [
      {
        id: 'A7.treated',
        kind: 'triState',
        label: 'Bạn đã dùng thuốc gì để điều trị đợt mày đay này chưa?',
        source: 'BA CẤP 4.1',
        children: {
          yes: [{ id: 'A7.meds', kind: 'meds', label: '' }],
        },
      },
    ],
  },
  {
    branch: 'A',
    section: 'A8',
    title: 'A.8 TIỀN SỬ BẢN THÂN',
    gap: 16,
    questions: [
      {
        id: 'A8.history',
        kind: 'group',
        label: 'Tiền sử mày đay của bạn',
        source: 'BA CẤP 4.2',
        children: {
          all: [
            { id: 'A8.count', kind: 'number', variant: 'tile', label: 'SỐ LẦN BỊ TRƯỚC', unit: 'lần' },
            { id: 'A8.firstAge', kind: 'number', variant: 'tile', label: 'TUỔI LẦN ĐẦU', unit: 'tuổi' },
          ],
        },
      },
      {
        id: 'A8.lastEpisode',
        kind: 'single',
        variant: 'chips',
        label: 'Đợt gần nhất trước đợt này cách đây bao lâu?',
        labelStyle: 'subtitle',
        options: [
          { value: 'under1m', label: 'Dưới 1 tháng' },
          { value: '1to6m', label: '1–6 tháng' },
          { value: '6to12m', label: '6–12 tháng' },
          { value: 'over1y', label: 'Trên 1 năm' },
        ],
      },
      {
        id: 'A8.duration',
        kind: 'single',
        variant: 'chips',
        label: 'Mỗi đợt thường kéo dài trung bình bao lâu?',
        labelStyle: 'subtitle',
        options: [
          { value: 'hours', label: 'Vài giờ' },
          { value: '1to3d', label: '1–3 ngày' },
          { value: '4to7d', label: '4–7 ngày' },
          { value: '1to6w', label: '1–6 tuần' },
        ],
      },
      {
        id: 'A8.fromStep3',
        kind: 'notice',
        label: '',
        note: { text: allergyNotice, tone: 'success', icon: 'SyncOutlined' },
        visibleWhen: hasIntakeAllergy,
      },
    ],
  },
  {
    branch: 'A',
    section: 'A9',
    title: 'A.9 TIỀN SỬ GIA ĐÌNH',
    gap: 18,
    questions: [
      {
        id: 'A9.family',
        kind: 'triState',
        label: 'Trong gia đình bạn có ai từng mắc mày đay hoặc các bệnh dị ứng/miễn dịch tương tự không?',
        source: 'BA CẤP 4.3',
        children: {
          yes: [{ id: 'A9.people', kind: 'people', label: 'GHI RÕ TỪNG NGƯỜI', labelStyle: 'caption' }],
        },
      },
    ],
  },
];
