import type { AntIconName } from '@/shared/components/icons/ant-icon-paths';
import type { IntakeBranch } from '@/patient/logic/branching';

/** One stored answer. The shape is not a contract yet: the backend has not published one (B2). */
export type AnswerValue = string | number | string[] | Record<string, unknown> | Record<string, unknown>[];

/** Answers of one record, keyed by the stable question id ("A2.skin"). */
export type Answers = Record<string, AnswerValue>;

/**
 * How a question is drawn. Everything up to `chips` is drawn by `QuestionView` from plan 01, `dateChips` to `meds` and the
 * draw-only kinds from plan 02; `lesionForms` and `photoReuse` (BN-B3) from plan 04.
 */
export type QuestionKind =
  | 'single'
  | 'multi'
  | 'triState'
  | 'number'
  | 'text'
  | 'chips'
  | 'dateChips'
  | 'grid'
  | 'people'
  | 'meds'
  | 'lesionForms'
  // The photo of BN-B3a: reuse the intake photo or take a new one; the answer is `{ source: 'reuse' | 'new'; uri?: string }`.
  | 'photoReuse'
  // A table of rows, each with its own Có / Không / Không rõ (BN-B7); the answer is one object keyed by row id.
  | 'triStateTable'
  // Draw only: no answer is stored. `photos` is the card of the intake photos (BN-A2), `notice` a note alone (BN-A8),
  // `group` lays its `children.all` side by side in `columns` columns under one title (BN-A8).
  | 'photos'
  | 'notice'
  | 'group';

export type QuestionOption = {
  value: string;
  label: string;
  /** Grey second line under the label (BN-B2). */
  hint?: string;
  /** The red answer of a question that raises an alarm (BN-A3 "Khó thở"). */
  danger?: boolean;
  /**
   * In a `multi` question drawn as rows, the options that have a `group` come after the rows as pills under that caption
   * ("CÓ YẾU TỐ KÍCH THÍCH" of BN-B3b, "SAU KHI DÙNG THUỐC" of BN-B4a); options with the same caption must follow each other.
   */
  group?: string;
};

/** The tinted box under a question: blue for a pointer, green for what the answer opens up next. */
export type QuestionNote = {
  /** A function when the text depends on the intake draft, read each time the question is drawn. */
  text: string | (() => string);
  tone?: 'info' | 'success' | 'peach';
  /** Replaces the icon of the tone. */
  icon?: AntIconName;
  /** A picture in place of the icon (BN-B9a "Trả lời thật giúp bác sĩ …"). */
  illustration?: 'doctorChat';
};

/** The red box that opens under a question when an answer marked `danger` is chosen (BN-A3, BN-B4b). */
export type QuestionDangerNotice = {
  /** Bold first part. */
  title: string;
  text: string;
  /** Only the words, without "Gọi hotline" and "Tôi vẫn ổn": BN-B4b draws the box like that. */
  plain?: boolean;
};

/** One line of a `triStateTable` (BN-B7). */
export type QuestionRow = {
  id: string;
  label: string;
  /** Green line under the row when the answer comes from Bước 3 of the intake ("Đã lấy từ Bước 3: …"). */
  fromStep3?: string | (() => string);
  /** The answer already known from the intake: shown as chosen until the patient picks another one. */
  prefill?: () => 'yes' | 'no' | 'unknown' | undefined;
};

export type Question = {
  /** Stable, never reused: it is the key of the stored answer. */
  id: string;
  kind: QuestionKind;
  label: string;
  /** Grey words right after `label` in the same line ("(không bắt buộc)" of BN-B9b). */
  labelSuffix?: string;
  hint?: string;
  options?: QuestionOption[];
  /** Fixed unit after a number ("tuần", "lần"); after the time field of a `meds` card (BN-B6). */
  unit?: string;
  /** Options that exclude every other one in a `multi` question ("Không có"). */
  exclusive?: string[];
  /** Fields that show only while their parent option is chosen. */
  children?: Record<string, Question[]>;
  visibleWhen?: (answers: Answers) => boolean;
  /** Where the question comes from, printed as a tag: "BA CẤP 2.1", "SUY LUẬN", "MỚI". */
  source?: string;
  /** A second, grey tag next to `source` (BN-B3c "Ma trận"). */
  extraTag?: string;
  /**
   * `label` as the big question (default), a small grey caption, a medium sub-question, a plain grey line of guidance (BN-B7)
   * or a smaller grey line (BN-B4c "Cách nhau bao lâu?").
   */
  labelStyle?: 'title' | 'caption' | 'subtitle' | 'plain' | 'small';
  /** Space between the label and the answers when the design's is not the one of the `labelStyle` (BN-B3b, BN-B4c use 10 for a sub-question). */
  headGap?: number;
  /** Extra space above the question, may be negative, when the design's gap to the question before is not the step's (BN-B4c). */
  nudge?: number;
  /** Draws `source` right after the label instead of above it (BN-B3b "Cái nào xảy ra thường xuyên hơn? SUY LUẬN"). */
  sourceInline?: boolean;
  /** The fields of a chosen option hang 6 under the rows instead of the usual gap (BN-B3d). */
  tightChildren?: boolean;
  /** Columns of a `chips` grid (default 3). */
  columns?: number;
  /** Text size of a `chips` grid: 14 by default, 13 for the long labels of BN-B4c "Cách nhau bao lâu?". */
  chipFontSize?: 13 | 14;
  /**
   * `multi` and `single` as a wrap of pills instead of rows; `text` as one line (BN-A4); `number` as − and + buttons, as a tile
   * with its caption and a big number (BN-A8), `inline` inside the row of its parent option (BN-A5 "Nôn"), or `beside` the
   * Có / Không buttons of its parent (BN-B5 "Đã từng cấp cứu / nhập viện": the box and its unit sit to the right). `meds` as
   * `collapsible`: one card open, the others folded to a line with their name, no captions (BN-B6).
   */
  variant?: 'chips' | 'stepper' | 'line' | 'tile' | 'inline' | 'beside' | 'collapsible';
  placeholder?: string;
  note?: QuestionNote;
  dangerNotice?: QuestionDangerNotice;
  /** The text of the "+" button of a `grid` question ("Dấu hiệu nhiễm trùng khác"). */
  addLabel?: string;
  /** The lines of a `triStateTable`. */
  rows?: QuestionRow[];
  /** Space between the rows of a `single` or `multi` question when the design's is not 8 (BN-B2 uses 10). */
  rowGap?: number;
};

export type Step = {
  branch: IntakeBranch;
  /** Section id: "A2", "B10". */
  section: string;
  /** A section of several screens (B.3 has 4, B.4 has 3) lists one `Step` per screen; this is the screen's place, from 1 (default). */
  page?: number;
  /** The text of the header, as the design prints it ("A.2 DA"). */
  title: string;
  questions: Question[];
  /** Space between the questions, when the design's screen is not 16. */
  gap?: number;
};
