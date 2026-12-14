import type { EntityFormField } from '@/admin/components/entity-form-sheet';

/** The form of a role (task 5.3). The code is what the backend checks; the app signs in by the four built-in codes. */
export const ROLE_FORM_FIELDS: EntityFormField[] = [
  { key: 'code', label: 'Mã vai trò', placeholder: 'ky_thuat_vien', autoCapitalize: 'none' },
  { key: 'name', label: 'Tên hiển thị', placeholder: 'Kỹ thuật viên' },
  { key: 'description', label: 'Mô tả', multiline: true },
];

/** The same form for a built-in role: its code cannot change. */
export const BUILT_IN_ROLE_FORM_FIELDS: EntityFormField[] = ROLE_FORM_FIELDS.map((field) =>
  field.key === 'code' && field.kind !== 'select' ? { ...field, readOnly: true } : field,
);
