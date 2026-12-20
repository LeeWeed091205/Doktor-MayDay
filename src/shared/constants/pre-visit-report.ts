// Vietnamese labels of the values of the pre-visit report (MEDICAL_RECORDS_*_PRE_VISIT_REPORT, B.9), shared by the patient's
// form and the doctor's read-only card. The backend sends the slugs; the wording is the app's reading of them.

export const MEDICATION_ADHERENCE_LABEL = {
  dung_deu: 'Dùng thuốc đều',
  dung_khong_deu: 'Dùng thuốc không đều',
  tu_dung_thuoc: 'Tự ngưng thuốc',
  khong_duoc_ke_don: 'Không được kê đơn',
} as const;

export const NON_ADHERENCE_REASON_LABEL = {
  quen_uong: 'Quên uống',
  tu_dung_giam_lieu: 'Tự giảm liều',
  tac_dung_phu: 'Tác dụng phụ',
  dung_khong_do: 'Dùng nhưng không đỡ',
  khong_mua_duoc: 'Không mua được thuốc',
  khac: 'Lý do khác',
} as const;

export const TREATMENT_RESPONSE_LABEL = {
  het_trieu_chung: 'Hết triệu chứng',
  do_nhieu: 'Đỡ nhiều',
  do_mot_phan: 'Đỡ một phần',
  khong_do: 'Không đỡ',
  nang_hon: 'Nặng hơn',
} as const;

export type MedicationAdherence = keyof typeof MEDICATION_ADHERENCE_LABEL;
export type NonAdherenceReason = keyof typeof NON_ADHERENCE_REASON_LABEL;
export type TreatmentResponse = keyof typeof TREATMENT_RESPONSE_LABEL;

/** The label of a value the backend sent; a slug the app does not know is shown as it came rather than hidden. */
export function labelOf(labels: Record<string, string>, value: string | null | undefined): string {
  return value == null ? '' : (labels[value] ?? value);
}
