import type { DoctorDraft } from '@/admin/api/users';

export type DoctorDraftErrors = Partial<Record<keyof DoctorDraft, string>>;

const USERNAME_PATTERN = /^[a-z0-9.]{3,}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^0\d{9}$/;

/**
 * Step 1 of AD-22. "Thiếu khoa / phòng" and "SĐT sai định dạng" are the sentences AD-29 uses for the same mistakes; the
 * others are the agent's (Needs designer sign-off). The phone may hold spaces ("0987 654 321").
 */
export function validateDoctorDraft(draft: DoctorDraft): DoctorDraftErrors {
  const errors: DoctorDraftErrors = {};

  if (draft.fullName.trim() === '') {
    errors.fullName = 'Nhập họ và tên';
  }
  if (!USERNAME_PATTERN.test(draft.username.trim())) {
    errors.username = 'Tên đăng nhập gồm chữ thường, số, dấu chấm, tối thiểu 3 ký tự';
  }
  if (draft.unit.trim() === '') {
    errors.unit = 'Thiếu khoa / phòng';
  }
  if (!EMAIL_PATTERN.test(draft.email.trim())) {
    errors.email = 'Email không đúng định dạng';
  }
  if (!PHONE_PATTERN.test(draft.phone.replace(/\s/g, ''))) {
    errors.phone = 'SĐT sai định dạng';
  }

  return errors;
}
