import type { WorklistItem } from '@/doctor/api/worklist';

const pad = (value: number) => String(value).padStart(2, '0');

function sameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function clock(date: Date): string {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** First letter of the first and the last word: "Trần Thị Bình" gives "TB" (as in the design). */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/);
  const first = Array.from(words[0] ?? '')[0] ?? '';
  if (words.length === 1) {
    return first.toUpperCase();
  }
  const last = Array.from(words[words.length - 1])[0] ?? '';
  return (first + last).toUpperCase();
}

export function ageFrom(birthDate: string | undefined, now: Date): number | undefined {
  if (!birthDate) {
    return undefined;
  }
  const born = new Date(birthDate);
  if (Number.isNaN(born.getTime())) {
    return undefined;
  }
  let age = now.getFullYear() - born.getFullYear();
  const hadBirthday =
    now.getMonth() > born.getMonth() || (now.getMonth() === born.getMonth() && now.getDate() >= born.getDate());
  if (!hadBirthday) {
    age -= 1;
  }
  return age;
}

/** "12/05/1992" for an ISO date; empty when it cannot be read. */
export function formatDate(iso: string | undefined): string {
  const date = iso ? new Date(iso) : undefined;
  if (!date || Number.isNaN(date.getTime())) {
    return '';
  }
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
}

/** "09/10/2026 08:45" for an ISO date-time; empty when it cannot be read. */
export function formatDateTime(iso: string | undefined): string {
  const date = iso ? new Date(iso) : undefined;
  if (!date || Number.isNaN(date.getTime())) {
    return '';
  }
  return `${formatDate(iso)} ${clock(date)}`;
}

/** "Chào buổi sáng" / "Chào buổi chiều" / "Chào buổi tối" by the device clock. */
export function greeting(now: Date): string {
  const hour = now.getHours();
  if (hour < 12) {
    return 'Chào buổi sáng';
  }
  return hour < 18 ? 'Chào buổi chiều' : 'Chào buổi tối';
}

/** "Hôm nay, 09/10/2026". */
export function todayLabel(now: Date): string {
  return `Hôm nay, ${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()}`;
}

/** Line under the patient name on the list card: "BN-000123 · Nữ · 34 tuổi". */
export function recordMeta(item: WorklistItem, now: Date): string {
  const age = ageFrom(item.birthDate, now);
  return [item.patientCode, item.gender, age === undefined ? undefined : `${age} tuổi`].filter(Boolean).join(' · ');
}

/** Right side of the card footer: "Tạo 08:45 hôm nay", "Cập nhật 07:52", "Cập nhật hôm qua" (as in the design). */
export function recordTimeLabel(item: WorklistItem, now: Date): string {
  const created = item.status === 'pending';
  const date = new Date(created ? item.createdAt : (item.updatedAt ?? item.createdAt));
  const verb = created ? 'Tạo' : 'Cập nhật';
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  if (sameDay(date, now)) {
    return created ? `${verb} ${clock(date)} hôm nay` : `${verb} ${clock(date)}`;
  }
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  if (sameDay(date, yesterday)) {
    return `${verb} hôm qua`;
  }
  return `${verb} ${pad(date.getDate())}/${pad(date.getMonth() + 1)}`;
}

/** Lower-case and strip diacritics so "binh" finds "Bình". */
export function searchKey(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase();
}
