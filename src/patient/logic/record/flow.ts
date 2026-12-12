import type { IntakeBranch } from '@/patient/logic/branching';
import type { Answers } from '@/patient/logic/record/types';

export type SectionInfo = {
  /** "A2", "B10": the key used in routes and in question ids. */
  id: string;
  /** "A.2", "B.10": what the design prints. */
  label: string;
  /** Name on the section map (BN-A00, BN-B00). */
  name: string;
  /** Small tag after the name on the map: "Theo B.2", "MỚI". */
  tag?: string;
};

function section(branch: IntakeBranch, number: number, name: string, tag?: string): SectionInfo {
  return { id: `${branch}${number}`, label: `${branch}.${number}`, name, tag };
}

/** Every section of each branch, in the order the design lists them. Names are those of BN-A00 and BN-B00. */
export const SECTIONS: Record<IntakeBranch, SectionInfo[]> = {
  A: [
    section('A', 1, 'Thời gian diễn biến'),
    section('A', 2, 'Biểu hiện tại Da'),
    section('A', 3, 'Biểu hiện Hô hấp'),
    section('A', 4, 'Biểu hiện Tuần hoàn'),
    section('A', 5, 'Biểu hiện Tiêu hoá'),
    section('A', 6, 'Nhiễm trùng gần đây'),
    section('A', 7, 'Điều trị đã dùng'),
    section('A', 8, 'Tiền sử bản thân'),
    section('A', 9, 'Tiền sử gia đình'),
  ],
  B: [
    section('B', 1, 'Chẩn đoán trước khi khám'),
    section('B', 2, 'Thời gian & biểu hiện'),
    section('B', 3, 'Đặc điểm sẩn phù', 'Theo B.2'),
    section('B', 4, 'Đặc điểm phù mạch', 'Theo B.2'),
    section('B', 5, 'Các đợt bệnh trước đây'),
    section('B', 6, 'Thuốc đã dùng trước khám'),
    section('B', 7, 'Tiền sử bản thân'),
    section('B', 8, 'Tiền sử gia đình'),
    section('B', 9, 'Tuân thủ & đáp ứng', 'MỚI'),
    section('B', 10, 'Ảnh theo dõi tái khám', 'MỚI'),
  ],
};

/** B.2 "Trong suốt thời gian bị bệnh, bạn có biểu hiện nào?": 'papule', 'angio' or 'both'. It decides B.3 and B.4. */
export const MANIFESTATION_ID = 'B2.manifestation';

/** The one place that knows B.3 and B.4 depend on B.2. */
function isVisible(branch: IntakeBranch, id: string, answers: Answers): boolean {
  if (branch !== 'B') {
    return true;
  }
  const manifestation = answers[MANIFESTATION_ID];
  if (id === 'B3') {
    return manifestation === 'papule' || manifestation === 'both';
  }
  if (id === 'B4') {
    return manifestation === 'angio' || manifestation === 'both';
  }
  return true;
}

/** The sections the patient goes through, in order: B.3 and B.4 only when B.2 says so. */
export function visibleSections(branch: IntakeBranch, answers: Answers): SectionInfo[] {
  return SECTIONS[branch].filter((item) => isVisible(branch, item.id, answers));
}

/** The section after `current`, or null when `current` is the last one (or is hidden and nothing follows it). */
export function nextSection(branch: IntakeBranch, current: string, answers: Answers): string | null {
  const all = SECTIONS[branch];
  const start = all.findIndex((item) => item.id === current);
  for (const item of all.slice(start + 1)) {
    if (isVisible(branch, item.id, answers)) {
      return item.id;
    }
  }
  return null;
}

/**
 * ASSUMPTION: the design does not say when a section counts as done (the ticks of BN-A00 and BN-B00). A section is done when the
 * patient has pressed "Tiếp tục" on its last screen, so a section whose questions are all optional can be done too. The mark is
 * stored like an answer, under "<section>.done".
 */
export function doneId(sectionId: string): string {
  return `${sectionId}.done`;
}

export function isSectionDone(sectionId: string, answers: Answers): boolean {
  return answers[doneId(sectionId)] !== undefined;
}

/** How many of the visible sections are done. */
export function countDone(branch: IntakeBranch, answers: Answers): number {
  return visibleSections(branch, answers).filter((item) => isSectionDone(item.id, answers)).length;
}

/** The first visible section not done yet, or null when all are done. */
export function firstPendingSection(branch: IntakeBranch, answers: Answers): string | null {
  return visibleSections(branch, answers).find((item) => !isSectionDone(item.id, answers))?.id ?? null;
}
