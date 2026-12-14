import type { StatusTagTone } from '@/admin/components/user-row';

/**
 * Words for the values the backend sends. The backend keeps Vietnamese values without accents (CONVENTIONS.md) or English codes; the
 * exact values are not documented, so an unknown value is shown as it is [Unverified: only the cases below were guessed].
 */

export function recordTypeLabel(type: string | null): string {
  const key = (type ?? '').toLowerCase();
  if (key.includes('man')) {
    return 'Mày đay mạn';
  }
  if (key.includes('cap')) {
    return 'Mày đay cấp';
  }
  return type ?? '—';
}

export function recordStatusTone(status: string | null): StatusTagTone {
  const key = (status ?? '').toLowerCase();
  if (key.includes('hoan') || key.includes('complete') || key.includes('done')) {
    return 'success';
  }
  if (key.includes('nhap') || key.includes('draft')) {
    return 'gold';
  }
  return 'default';
}

export function yesNo(value: boolean | null): string {
  return value === null ? '—' : value ? 'Có' : 'Không';
}

export function text(value: string | number | null | undefined): string {
  return value === null || value === undefined || value === '' ? '—' : String(value);
}
