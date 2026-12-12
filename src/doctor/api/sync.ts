import { ApiError, getApiBaseUrl, request } from '@/shared/api/client';
import { getRecord, saveRecord, type RecordSections } from '@/doctor/api/records';

// ASSUMPTION (blocker B2): the backend contract is not published yet, and so is how it merges a save. The paths
// (/records/<id>/sync-conflicts, .../resolve) and the field names below follow the BS-44 design and its sample data.
// Replace them when BE delivers OpenAPI. There is no real offline mode in the app: the conflicts are a mock scenario.

/** Which copy of a field the doctor keeps. */
export type SyncChoice = 'local' | 'server';

/** One field changed on this phone while offline and on the server in the meantime (BS-44). */
export type SyncConflict = {
  id: string;
  /** "B2 · Thời gian khởi phát". */
  fieldLabel: string;
  /** Value on this phone, as shown: "14 tuần". */
  local: string;
  /** Value on the server, as shown: "12 tuần". */
  server: string;
  /** Who changed it on the server and when: "Bệnh nhân sửa 09:50". */
  serverBy: string;
};

export type SyncConflictsResult = {
  source: 'mock' | 'http';
  /** Start and end of the offline period: "09:48" and "09:58". */
  offlineFrom: string;
  offlineTo: string;
  conflicts: SyncConflict[];
  /** Fields that did not conflict and are already synced ("Các trường không xung đột (14)"). */
  syncedCount: number;
};

/** `ApiError` only carries message and status; the sync screen also shows the trace ID. */
export class SyncApiError extends ApiError {
  readonly traceId?: string;

  constructor(message: string, status: number, details: { traceId?: string } = {}) {
    super(message, status);
    this.name = 'SyncApiError';
    this.traceId = details.traceId;
  }
}

/** Mock scenarios, picked from the dev screen `/dev/sync`. They only affect the mock branch. */
export type SyncScenario = 'normal' | 'error';

type MockConflict = {
  display: SyncConflict;
  /** What is written into the record for each choice: only the fields that differ, the save merges them. */
  patches: Record<SyncChoice, Partial<RecordSections>>;
};

type RecordSync = {
  offlineFrom: string;
  offlineTo: string;
  syncedCount: number;
  conflicts: MockConflict[];
};

// Fictional data only: the sample of the BS-44 design. The "server" values are the ones of the sample record in
// `records.ts` (12 weeks, 120/80); the "local" values only exist here.
function createSampleSync(): RecordSync {
  return {
    offlineFrom: '09:48',
    offlineTo: '09:58',
    syncedCount: 14,
    conflicts: [
      {
        display: {
          id: 'onset',
          fieldLabel: 'B2 · Thời gian khởi phát',
          local: '14 tuần',
          server: '12 tuần',
          serverBy: 'Bệnh nhân sửa 09:50',
        },
        patches: {
          local: { course: { onsetWeeks: '14' } },
          server: { course: { onsetWeeks: '12' } },
        },
      },
      {
        display: {
          id: 'bp',
          fieldLabel: 'B4 · Huyết áp',
          local: '125 / 80 mmHg',
          server: '120 / 80 mmHg',
          serverBy: 'BS. Lê Minh Hà 09:55',
        },
        patches: {
          local: { history: { bpSystolic: '125', bpDiastolic: '80' } },
          server: { history: { bpSystolic: '120', bpDiastolic: '80' } },
        },
      },
    ],
  };
}

function createMockState(): Record<string, RecordSync> {
  return { 'HS-2026-00412': createSampleSync() };
}

// Mock state lives in memory: a resolved conflict must stay resolved when the screen is opened again.
let mockState = createMockState();
let mockScenario: SyncScenario = 'normal';

export function setSyncScenario(scenario: SyncScenario): void {
  mockScenario = scenario;
}

export function getSyncScenario(): SyncScenario {
  return mockScenario;
}

/** Back to the sample conflicts and the 'normal' scenario. It does not touch the records: see `resetRecordsMock`. */
export function resetSyncMock(): void {
  mockState = createMockState();
  mockScenario = 'normal';
}

function failIfErrorScenario(): void {
  if (mockScenario === 'error') {
    throw new SyncApiError('Máy chủ trả lỗi 503.', 503, { traceId: 'e7a1-3c40' });
  }
}

/** A record that exists in `records.ts` but has no sample data has nothing to resolve. */
function syncOf(recordId: string): RecordSync {
  if (!mockState[recordId]) {
    mockState[recordId] = { offlineFrom: '', offlineTo: '', syncedCount: 0, conflicts: [] };
  }
  return mockState[recordId];
}

/** Throws the 404 of `getRecord` for a record that does not exist; the mock reads `records.ts`, it only writes through `saveRecord`. */
async function requireRecord(recordId: string): Promise<RecordSync> {
  await getRecord(recordId);
  return syncOf(recordId);
}

/** Fields changed while offline and on the server in the meantime (BS-44). Throws an `ApiError` with status 404 for an unknown record. */
export async function getSyncConflicts(recordId: string): Promise<SyncConflictsResult> {
  if (!getApiBaseUrl()) {
    failIfErrorScenario();
    const state = await requireRecord(recordId);
    return {
      source: 'mock',
      offlineFrom: state.offlineFrom,
      offlineTo: state.offlineTo,
      conflicts: state.conflicts.map((conflict) => ({ ...conflict.display })),
      syncedCount: state.syncedCount,
    };
  }

  const result = await request<Omit<SyncConflictsResult, 'source'>>(
    `/records/${encodeURIComponent(recordId)}/sync-conflicts`,
  );
  return { ...result, source: 'http' };
}

/**
 * Keeps the chosen copy of every conflict (BS-44 "Lưu lựa chọn & đồng bộ"): writes the chosen values into the record with
 * `saveRecord` and only then clears the conflicts. Throws an `ApiError` with status 422 when there is nothing to resolve,
 * a conflict has no choice or a choice is not 'local' or 'server'; an error of `saveRecord` (409 for a completed record,
 * 503, 404) is passed on and the conflicts stay.
 */
export async function resolveSyncConflicts(recordId: string, choices: Record<string, SyncChoice>): Promise<void> {
  if (!getApiBaseUrl()) {
    failIfErrorScenario();
    const state = await requireRecord(recordId);
    if (state.conflicts.length === 0) {
      throw new ApiError('Không còn xung đột cần xử lý.', 422);
    }

    const merged: Record<string, object> = {};
    for (const conflict of state.conflicts) {
      const choice = choices[conflict.display.id];
      if (choice !== 'local' && choice !== 'server') {
        throw new ApiError(`Chưa chọn bản giữ lại cho "${conflict.display.fieldLabel}".`, 422);
      }
      const patch = conflict.patches[choice] as Record<string, object>;
      for (const section of Object.keys(patch)) {
        merged[section] = { ...merged[section], ...patch[section] };
      }
    }

    // The conflicts are cleared only after the record is saved, so a failed save can be tried again.
    await saveRecord(recordId, merged as Partial<RecordSections>);
    state.conflicts = [];
    return;
  }

  await request<unknown>(`/records/${encodeURIComponent(recordId)}/sync-conflicts/resolve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ choices }),
  });
}
