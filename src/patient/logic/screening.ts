export type ScreeningSign = {
  id: string;
  label: string;
};

/** The four red-flag signs of BN-01, worded as the design has them. Pure data: the screening works with no network (BN-04). */
export const SCREENING_SIGNS: readonly ScreeningSign[] = [
  { id: 'breathing', label: 'Khó thở, thở khò khè hoặc cảm giác nghẹn họng' },
  { id: 'faint', label: 'Chóng mặt, xây xẩm mặt mày, tức ngực hoặc cảm thấy sắp ngất' },
  { id: 'swelling', label: 'Sưng nề nhanh ở môi, lưỡi hoặc cổ họng' },
  { id: 'abdomen', label: 'Đau bụng quặn hoặc nôn mửa liên tục' },
];

/** BN-02: one sign or more means a risk of anaphylaxis, so the flow stops. */
export function hasDangerSign(selectedIds: readonly string[]): boolean {
  return SCREENING_SIGNS.some((sign) => selectedIds.includes(sign.id));
}
