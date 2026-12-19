import { RECORD_STATUS_LABEL, type RecordStatus } from '@/doctor/api/medical-records';
import { StickerTag } from '@/shared/components/flat-records/sticker-tag';
import type { StickerKind } from '@/shared/components/flat-records/stickers';

/** The backend's status → the look and the picture of the tag (the label comes from the API constants). */
const KIND: Record<RecordStatus, StickerKind> = {
  draft: 'draft',
  pending: 'pending',
  in_progress: 'doing',
  completed: 'done',
  cancelled: 'cancel',
};

type RecordStatusTagProps = {
  status: RecordStatus | null;
  /** 'sm' in the cards of the list, 'lg' at the head of a record. */
  size?: 'sm' | 'lg';
  /** On the purple banner. */
  onDark?: boolean;
};

/** The status of a doctor's record as a sticker tag. Nothing for a status the app does not know. */
export function RecordStatusTag({ status, size = 'sm', onDark = false }: RecordStatusTagProps) {
  return status ? <StickerTag kind={KIND[status]} label={RECORD_STATUS_LABEL[status]} size={size} onDark={onDark} /> : null;
}
