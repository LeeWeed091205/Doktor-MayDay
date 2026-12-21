import { createFormRecord } from '@/doctor/api/record-forms';
import type { RecordType } from '@/doctor/api/medical-records';
import { getMyRecordList, myPatientId, openRecordOf, type MyRecordItem } from '@/patient/api/my-records';
import { ApiError, isApiError } from '@/shared/api/client';
import { ResponseCode } from '@/shared/api/response-codes';

// The patient creates their own record (task 7.17, FORM_CREATE_RECORD). Backend only: without EXPO_PUBLIC_API_URL the
// patient declares in the mock intake.

/** The patient's own form for an acute record, seeded by the backend (V7). A chronic record has no form. */
const ACUTE_TEMPLATE_ID = 'CAP_TU_KHAI';

const TEMPLATE_LOCKED = 'Mẫu khai báo đang tạm khoá. Bạn thử lại sau hoặc liên hệ phòng khám.';
const OPEN_RECORD = 'Bạn đang có một hồ sơ chưa đóng, nên chưa tạo thêm được.';
const OPEN_RECORD_OR_LOCKED = 'Bạn đang có một hồ sơ chưa đóng, hoặc mẫu khai báo đang tạm khoá. Liên hệ phòng khám để được hỗ trợ.';
const CHRONIC_NOT_SUPPORTED = 'Máy chủ chưa cho bệnh nhân tự tạo hồ sơ mày đay mạn. Liên hệ phòng khám để bác sĩ tạo hồ sơ cho bạn.';

/** The backend refused because of what the patient already has; `record` is the open record, when it is known. */
export class RecordBlockedError extends ApiError {
  readonly record?: MyRecordItem;

  constructor(message: string, source: ApiError, record?: MyRecordItem) {
    super(message, source.status, source.code, source.errorKey);
    this.name = 'RecordBlockedError';
    this.record = record;
  }
}

/**
 * Creates an empty record for the signed-in patient and resolves to its id. The type cannot be changed afterwards.
 * A patient has one open record at a time. The backend answers the same code (1005) for that and for a form that is switched
 * off, so the list of records is read to tell which it was.
 */
export async function createMyRecord(type: RecordType): Promise<string> {
  try {
    return await createFormRecord({ patientId: myPatientId(), type, templateId: type === 'CAP' ? ACUTE_TEMPLATE_ID : undefined });
  } catch (error) {
    if (isApiError(error, ResponseCode.CONFLICT)) {
      const list = await getMyRecordList().catch(() => null);
      const record = list ? openRecordOf(list) : undefined;
      if (record) throw new RecordBlockedError(OPEN_RECORD, error, record);
      // A chronic record has no form, so only an open record is left.
      if (type === 'MAN') throw new RecordBlockedError(OPEN_RECORD, error);
      throw new RecordBlockedError(list?.complete ? TEMPLATE_LOCKED : OPEN_RECORD_OR_LOCKED, error);
    }
    if (type === 'CAP' && isApiError(error, ResponseCode.RESOURCE_NOT_FOUND)) {
      throw new ApiError(TEMPLATE_LOCKED, error.status, error.code);
    }
    // A backend that still wants `template_id` refuses a chronic record, the only thing this request can be wrong about.
    if (type === 'MAN' && isApiError(error, ResponseCode.INVALID_REQUEST)) {
      throw new ApiError(CHRONIC_NOT_SUPPORTED, error.status, error.code);
    }
    throw error;
  }
}
