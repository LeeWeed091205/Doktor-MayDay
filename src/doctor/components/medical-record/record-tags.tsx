import {
  RECORD_STATUS_LABEL,
  RECORD_TYPE_LABEL,
  type RecordStatus,
  type RecordType,
} from '@/doctor/api/medical-records';
import { RecordTag, type RecordTagTone } from '@/shared/components/records/record-tag';

const TYPE_TONE: Record<RecordType, RecordTagTone> = { CAP: 'cyan', MAN: 'purple' };

// Gold and blue match the "Chờ nhận" and "Đang xử lý" tags of the old worklist.
const STATUS_TONE: Record<RecordStatus, RecordTagTone> = {
  draft: 'default',
  pending: 'gold',
  in_progress: 'blue',
  completed: 'green',
  cancelled: 'default',
};

/** "Mày đay cấp" or "Mày đay mạn". Nothing for a type the app does not know. */
export function RecordTypeTag({ type }: { type: RecordType | null }) {
  return type ? <RecordTag label={RECORD_TYPE_LABEL[type]} tone={TYPE_TONE[type]} /> : null;
}

/** "Nháp", "Chờ xử lý", "Đang xử lý", "Hoàn tất" or "Đã huỷ". Nothing for a status the app does not know. */
export function RecordStatusTag({ status }: { status: RecordStatus | null }) {
  return status ? <RecordTag label={RECORD_STATUS_LABEL[status]} tone={STATUS_TONE[status]} /> : null;
}
