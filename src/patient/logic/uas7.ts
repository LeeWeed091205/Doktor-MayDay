// Shared vocabulary of the UAS7 diary (BN-60..BN-62). The weekly score is the backend's job (the design says "Backend tính
// UAS7, không tính ở app"), so nothing here adds days up; it only names the pieces the screens draw.

export const DAY_KEYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'] as const;
export type DayKey = (typeof DAY_KEYS)[number];

/** The weekday as a sentence says it ("Bạn quên điền thứ Ba"). */
export const DAY_NAMES: Record<DayKey, string> = {
  T2: 'thứ Hai',
  T3: 'thứ Ba',
  T4: 'thứ Tư',
  T5: 'thứ Năm',
  T6: 'thứ Sáu',
  T7: 'thứ Bảy',
  CN: 'Chủ nhật',
};

export type Rating = 0 | 1 | 2 | 3;

/** One day of the diary: how many wheals (HSS) and how itchy (ISS), each 0 to 3. */
export type DiaryEntry = { papules: Rating; itch: Rating };

export function dayPoints(entry: DiaryEntry): number {
  return entry.papules + entry.itch;
}

/** 'done' has an entry; 'today' is today with none yet; 'missed' is a past day with none; 'future' has not come. */
export type DayState = 'done' | 'today' | 'missed' | 'future';

export function dayState(entry: DiaryEntry | undefined, index: number, todayIndex: number): DayState {
  if (entry) {
    return 'done';
  }
  if (index === todayIndex) {
    return 'today';
  }
  return index < todayIndex ? 'missed' : 'future';
}

export const PAPULE_OPTIONS: { value: Rating; label: string }[] = [
  { value: 0, label: 'Không có' },
  { value: 1, label: 'Ít hơn 20 sẩn' },
  { value: 2, label: '20 – 50 sẩn' },
  { value: 3, label: 'Hơn 50 sẩn / mảng lớn' },
];

export const ITCH_OPTIONS: { value: Rating; label: string }[] = [
  { value: 0, label: 'Không' },
  { value: 1, label: 'Nhẹ' },
  { value: 2, label: 'Vừa' },
  { value: 3, label: 'Nặng' },
];

/**
 * ASSUMPTION: the design only names two levels ("Trung bình" for 18 and 24, "Nặng" for 31). The bands below follow the
 * commonly published UAS7 ranges ([Unverified] against the hospital's own protocol) and wait for the clinicians to confirm.
 * The label of a score normally comes with the score from the backend; this is the mock's stand-in.
 */
export function scoreLevel(score: number): string {
  if (score >= 28) {
    return 'Nặng';
  }
  if (score >= 16) {
    return 'Trung bình';
  }
  return 'Nhẹ';
}
