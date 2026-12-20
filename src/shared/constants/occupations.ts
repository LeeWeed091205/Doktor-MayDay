/** The occupations the backend accepts (without marks) and the label each one shows; shared by the admin form and the doctor's patient card. */
export const OCCUPATIONS: { value: string; label: string }[] = [
  { value: 'Cong nhan', label: 'Công nhân' },
  { value: 'Nong dan', label: 'Nông dân' },
  { value: 'Hoc sinh - Sinh vien', label: 'Học sinh - Sinh viên' },
  { value: 'Can bo cong chuc', label: 'Cán bộ công chức' },
  { value: 'Khac', label: 'Khác' },
];

/** The label of a backend occupation code; the code itself never reaches the screen, so an unknown one gives ''. */
export function occupationLabel(value: string | null | undefined): string {
  return OCCUPATIONS.find((item) => item.value === value)?.label ?? '';
}
