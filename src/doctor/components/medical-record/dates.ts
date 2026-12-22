// Dates of the medical record screens. The doctor types and reads "DD/MM/YYYY"; the backend takes a `LocalDate` as
// 'YYYY-MM-DD' and a moment as ISO 8601 ("...Z"), shown in the device's time zone.

const pad = (value: number) => String(value).padStart(2, '0');

/** 'YYYY-MM-DD' -> "DD/MM/YYYY"; '' for null or a malformed value. */
export function formatDay(day: string | null): string {
  const match = day ? /^(\d{4})-(\d{2})-(\d{2})/.exec(day) : null;
  return match ? `${match[3]}/${match[2]}/${match[1]}` : '';
}

/** ISO moment -> "DD/MM/YYYY HH:mm" in the device's time zone; '' for null or a malformed value. */
export function formatMoment(iso: string | null): string {
  const date = iso ? new Date(iso) : null;
  if (!date || Number.isNaN(date.getTime())) return '';
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

type Parts = { year: number; month: number; day: number; hour: number; minute: number };

/** Reads "DD/MM/YYYY" with an optional " HH:mm"; null when it is not a real date and time. */
function readInput(text: string, withTime: boolean): Parts | null {
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2}))?$/.exec(text.trim());
  if (!match || (!withTime && match[4] !== undefined)) return null;
  const [day, month, year] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const [hour, minute] = [Number(match[4] ?? 0), Number(match[5] ?? 0)];
  // Date rolls 31/02 over to March: a date that does not come back the same is not real.
  const date = new Date(year, month - 1, day, hour, minute);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null;
  if (hour > 23 || minute > 59) return null;
  return { year, month, day, hour, minute };
}

/** "DD/MM/YYYY" -> 'YYYY-MM-DD'; null when it is not a real date. */
export function parseDayInput(text: string): string | null {
  const parts = readInput(text, false);
  return parts ? `${parts.year}-${pad(parts.month)}-${pad(parts.day)}` : null;
}

/** Today as 'YYYY-MM-DD' in the device's time zone. */
export function todayDay(): string {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** True when a 'YYYY-MM-DD' day is after today (the dates below must never be chosen ahead of time). */
export function isFutureDay(day: string): boolean {
  return day > todayDay();
}

/** True when an ISO moment is later than now (one minute of slack for the clock). */
export function isFutureMoment(iso: string): boolean {
  return new Date(iso).getTime() > Date.now() + 60_000;
}

export const FUTURE_DAY_MESSAGE = 'Ngày không được ở tương lai.';
export const FUTURE_MOMENT_MESSAGE = 'Thời điểm không được ở tương lai.';

/** "DD/MM/YYYY" or "DD/MM/YYYY HH:mm" in the device's time zone -> ISO moment; null when it is not real. */
export function parseMomentInput(text: string): string | null {
  const parts = readInput(text, true);
  if (!parts) return null;
  return new Date(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute).toISOString();
}
