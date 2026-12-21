/** How the nurse screens show a value that may be missing. */

export function yesNo(value: unknown): string {
  return typeof value === 'boolean' ? (value ? 'Có' : 'Không') : '—';
}

export function text(value: unknown): string {
  return value === null || value === undefined || value === '' ? '—' : String(value);
}
