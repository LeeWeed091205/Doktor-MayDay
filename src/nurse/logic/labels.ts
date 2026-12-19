import type { StatusTagTone } from '@/admin/components/user-row';
import type { StickerKind } from '@/shared/components/flat-records/stickers';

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

/**
 * The status of a record as a sticker tag: the five values the backend lists for `GET /medical-records` (the doctor app reads
 * the same endpoint) with their words. Another value has no sticker: the screen shows it as it is.
 */
const RECORD_STATUS: Record<string, { kind: StickerKind; label: string }> = {
  draft: { kind: 'draft', label: 'Nháp' },
  pending: { kind: 'pending', label: 'Chờ xử lý' },
  in_progress: { kind: 'doing', label: 'Đang xử lý' },
  completed: { kind: 'done', label: 'Hoàn tất' },
  cancelled: { kind: 'cancel', label: 'Đã huỷ' },
};

export function recordStatusSticker(status: string | null): { kind: StickerKind; label: string } | undefined {
  return RECORD_STATUS[status ?? ''];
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
