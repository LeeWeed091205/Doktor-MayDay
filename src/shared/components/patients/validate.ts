import type { PatientGender } from '@/doctor/api/patients';

export type NewPatientForm = {
  code: string;
  name: string;
  /** What the doctor typed; use `normalizePhone` for the digits. */
  phone: string;
  /** dd/mm/yyyy as typed; use `parseDob` for the ISO date. */
  birthDate: string;
  gender: PatientGender;
  nationalId: string;
};

export type FormErrors = Partial<Record<'code' | 'phone' | 'birthDate' | 'nationalId', string>>;

// ASSUMPTION [Unverified]: the design states no validation rules; these follow the user's choice of 2026-12-08.
const CODE_PATTERN = /^BN-\d{6}$/;
const PHONE_PATTERN = /^0\d{9}$/;
const NATIONAL_ID_PATTERN = /^\d{12}$/;
const EARLIEST_YEAR = 1900;

export function normalizePhone(text: string): string {
  return text.replace(/\D/g, '');
}

/** "0912345456" becomes "0912 345 456" while typing (groups of 4, 3, 3). */
export function formatPhone(text: string): string {
  const digits = normalizePhone(text).slice(0, 10);
  return [digits.slice(0, 4), digits.slice(4, 7), digits.slice(7, 10)].filter(Boolean).join(' ');
}

/** Keeps digits only and inserts the slashes of dd/mm/yyyy as the doctor types. */
export function formatDobInput(text: string): string {
  const digits = text.replace(/\D/g, '').slice(0, 8);
  return [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4, 8)].filter(Boolean).join('/');
}

/** "18/07/1990" gives "1990-07-18"; null when it is not a real date. */
export function parseDob(text: string): string | null {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text);
  if (!match) {
    return null;
  }
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  const real = date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  return real && year >= EARLIEST_YEAR ? `${match[3]}-${match[2]}-${match[1]}` : null;
}

/** "1990-07-18" gives "18/07/1990" (for the date the HIS returns). */
export function isoToDob(iso: string): string {
  const [year, month, day] = iso.slice(0, 10).split('-');
  return year && month && day ? `${day}/${month}/${year}` : '';
}

export function isValidCode(code: string): boolean {
  return CODE_PATTERN.test(code.trim().toUpperCase());
}

/**
 * `ok` is true when every required field is filled and every filled field is valid. `errors` only holds messages for
 * fields that are filled but wrong: an empty required field just keeps the button disabled.
 * Messages are copy drafted by the agent; the design has none. Needs designer sign-off.
 */
export function validateNewPatient(form: NewPatientForm, now: Date = new Date()): { ok: boolean; errors: FormErrors } {
  const errors: FormErrors = {};
  let complete = true;

  if (!form.code.trim()) {
    complete = false;
  } else if (!isValidCode(form.code)) {
    errors.code = 'Mã bệnh nhân có dạng BN-000123.';
  }

  if (!form.name.trim()) {
    complete = false;
  }

  const phone = normalizePhone(form.phone);
  if (!phone) {
    complete = false;
  } else if (!PHONE_PATTERN.test(phone)) {
    errors.phone = 'Số điện thoại gồm 10 số, bắt đầu bằng 0.';
  }

  if (!form.birthDate) {
    complete = false;
  } else {
    const iso = parseDob(form.birthDate);
    if (!iso || new Date(`${iso}T00:00:00Z`).getTime() > now.getTime()) {
      errors.birthDate = 'Ngày sinh có dạng dd/mm/yyyy và không ở tương lai.';
    }
  }

  if (form.nationalId && !NATIONAL_ID_PATTERN.test(form.nationalId)) {
    errors.nationalId = 'Số CCCD gồm 12 số.';
  }

  return { ok: complete && Object.keys(errors).length === 0, errors };
}
