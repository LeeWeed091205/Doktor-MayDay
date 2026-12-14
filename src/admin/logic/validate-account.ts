import type { DoctorDraft } from '@/admin/api/users';

export type DoctorDraftErrors = Partial<Record<keyof DoctorDraft, string>>;

const USERNAME_PATTERN = /^[a-z0-9.]{3,}$/;
// The backend's user names include e-mail-like ones ("bacsi@mayday.example").
const BACKEND_USERNAME_PATTERN = /^[a-z0-9._@-]{3,100}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^0\d{9}$/;

/**
 * Step 1 of AD-22. "Thiếu khoa / phòng" and "SĐT sai định dạng" are the sentences AD-29 uses for the same mistakes; the
 * others are the agent's (Needs designer sign-off). The phone may hold spaces ("0987 654 321").
 */
export function validateDoctorDraft(
  draft: DoctorDraft,
  options: { live?: boolean; initialUsername?: string } = {},
): DoctorDraftErrors {
  const errors: DoctorDraftErrors = {};
  const username = draft.username.trim();

  if (draft.fullName.trim() === '') {
    errors.fullName = 'Nhập họ và tên';
  }
  // An unchanged user name is not checked again: it is read-only when editing.
  if (username !== options.initialUsername) {
    if (options.live && !BACKEND_USERNAME_PATTERN.test(username)) {
      errors.username = 'Tên đăng nhập gồm chữ thường không dấu, số, ".", "_", "-" hoặc "@", 3–100 ký tự';
    } else if (!options.live && !USERNAME_PATTERN.test(username)) {
      errors.username = 'Tên đăng nhập gồm chữ thường, số, dấu chấm, tối thiểu 3 ký tự';
    }
  }
  if (draft.unit.trim() === '') {
    errors.unit = options.live ? 'Chọn chi nhánh' : 'Thiếu khoa / phòng';
  }
  if (options.live && draft.role.trim() === '') {
    errors.role = 'Chọn vai trò';
  }
  // The backend has no e-mail: the field is hidden there.
  if (!options.live && !EMAIL_PATTERN.test(draft.email.trim())) {
    errors.email = 'Email không đúng định dạng';
  }
  if (!PHONE_PATTERN.test(draft.phone.replace(/\s/g, ''))) {
    errors.phone = 'SĐT sai định dạng';
  }

  return errors;
}
