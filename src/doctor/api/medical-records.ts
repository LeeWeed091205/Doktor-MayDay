import { ApiError } from '@/shared/api/client';
import type { MedicalRecordResponse } from '@/shared/api/generated/schema';
import * as medicalRecordsService from '@/shared/api/services/medical-records';

// Medical records of the backend (MEDICAL_RECORDS_*), for the screens under src/doctor/pages/medical-record/ (D1–D4).
// Those screens only open when EXPO_PUBLIC_API_URL is set (without it the old worklist and record screens stay), so this
// module has no mock: see docs/tasks/3-bac-si-ho-so.md.

/** CAP: acute urticaria (mày đay cấp), MAN: chronic (mày đay mạn). */
export type RecordType = 'CAP' | 'MAN';
export type RecordStatus = 'draft' | 'pending' | 'in_progress' | 'completed' | 'cancelled';

export const RECORD_TYPES: readonly RecordType[] = ['CAP', 'MAN'];
export const RECORD_STATUSES: readonly RecordStatus[] = ['draft', 'pending', 'in_progress', 'completed', 'cancelled'];

export const RECORD_TYPE_LABEL: Record<RecordType, string> = {
  CAP: 'Mày đay cấp',
  MAN: 'Mày đay mạn',
};

// The labels of the statuses the old worklist also has ("Đang xử lý", "Hoàn tất") are kept as they are.
export const RECORD_STATUS_LABEL: Record<RecordStatus, string> = {
  draft: 'Nháp',
  pending: 'Chờ xử lý',
  in_progress: 'Đang xử lý',
  completed: 'Hoàn tất',
  cancelled: 'Đã huỷ',
};

/** A completed or cancelled record cannot change any more: the backend refuses any update. */
export function isRecordClosed(status: RecordStatus | null): boolean {
  return status === 'completed' || status === 'cancelled';
}

/** "HS-12": how the screens show a `record_id`. */
export function recordCode(id: string): string {
  return `HS-${id}`;
}

export function toRecordType(value: string | null | undefined): RecordType | null {
  return value === 'CAP' || value === 'MAN' ? value : null;
}

export function toRecordStatus(value: string | null | undefined): RecordStatus | null {
  return RECORD_STATUSES.find((status) => status === value) ?? null;
}

export type MedicalRecordSummary = {
  id: string;
  patientId: string;
  patientName: string;
  /** null when the backend sends a value the app does not know. */
  type: RecordType | null;
  /** null when the backend sends a value the app does not know. */
  status: RecordStatus | null;
};

export type MedicalRecordFilter = {
  type?: RecordType;
  status?: RecordStatus;
};

export type MedicalRecordPage = {
  items: MedicalRecordSummary[];
  /** The page that was asked for, counted from 1. */
  page: number;
  hasMore: boolean;
  /** Records matching the filter on every page; absent when the backend did not say. */
  total?: number;
};

export const RECORDS_PAGE_SIZE = 20;

/** "No data or end of list": the answer to a page past the last one. */
const NO_DATA_CODE = '9994';

function toSummary(dto: MedicalRecordResponse): MedicalRecordSummary {
  return {
    id: String(dto.record_id ?? ''),
    patientId: String(dto.patient_id ?? ''),
    patientName: dto.full_name ?? '',
    type: toRecordType(dto.record_type),
    status: toRecordStatus(dto.status),
  };
}

/**
 * MEDICAL_RECORDS_LIST_MEDICAL_RECORDS, one page. `page` counts from 1, as the backend takes it; its answer counts
 * `number` from 0 (page 1 answers `number: 0`), so the page is not read back from it.
 */
export async function listMedicalRecords(filter: MedicalRecordFilter, page: number): Promise<MedicalRecordPage> {
  try {
    const data = await medicalRecordsService.listMedicalRecords({
      query: { record_type: filter.type, status: filter.status, page, size: RECORDS_PAGE_SIZE },
    });
    const totalPages = data.totalPages ?? 0;
    return {
      items: (data.content ?? []).map(toSummary),
      page,
      hasMore: page < totalPages,
      total: data.totalElements ?? undefined,
    };
  } catch (error) {
    // A page past the last one answers 9994, for example when records were deleted between two loads. An empty first
    // page answers 1000 with an empty list, so 9994 on page 1 is a real error.
    if (error instanceof ApiError && error.code === NO_DATA_CODE && page > 1) {
      return { items: [], page, hasMore: false };
    }
    throw error;
  }
}
