import {
  RECORD_STATUS_LABEL,
  RECORD_TYPE_LABEL,
  type RecordStatus,
  type RecordType,
} from '@/doctor/api/medical-records';
import { RecordTag, type RecordTagTone } from '@/shared/components/records/record-tag';
import { Colors } from '@/shared/constants/theme';

// The type is a filled pill in the app's own colours: coral for the acute record, purple for the chronic one.
const TYPE_TONE: Record<RecordType, RecordTagTone> = { CAP: 'orange', MAN: 'violet' };

// The status is a white pill with a coloured dot, so it never takes the colour of the type tag beside it.
const STATUS_DOT: Record<RecordStatus, string> = {
  draft: Colors.inkTertiary,
  pending: Colors.accent,
  in_progress: Colors.primary,
  completed: Colors.success,
  cancelled: Colors.inkTertiary,
};

/** "Mày đay cấp" or "Mày đay mạn". Nothing for a type the app does not know. */
export function RecordTypeTag({ type }: { type: RecordType | null }) {
  return type ? <RecordTag label={RECORD_TYPE_LABEL[type]} tone={TYPE_TONE[type]} /> : null;
}

/** "Nháp", "Chờ xử lý", "Đang xử lý", "Hoàn tất" or "Đã huỷ". Nothing for a status the app does not know. */
export function RecordStatusTag({ status }: { status: RecordStatus | null }) {
  return status ? <RecordTag label={RECORD_STATUS_LABEL[status]} tone="plain" dot={STATUS_DOT[status]} /> : null;
}
