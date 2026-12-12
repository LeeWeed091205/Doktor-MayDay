import { logAdminEvent } from '@/admin/api/audit';
import { adminRequest } from '@/admin/api/scenario';
import { RetryExhaustedError, withRetry } from '@/admin/logic/retry';
import { ApiError } from '@/shared/api/client';

// ASSUMPTION: the backend has not published a contract yet (B2), so the HIS APIs of the admin app are mocks. The connection,
// the 62% progress, the three sync problems and their numbers are the example data of AD-60 to AD-62 in the design; they are
// fictional. Every function goes through `adminRequest`, so the `fail` and `empty` scenarios of `/dev/admin` reach these
// screens too. Every write calls `logAdminEvent` INSIDE its `adminRequest` callback and only after all checks passed, so a
// refused write leaves no log entry. This module has no function that deletes or edits a medical record: a record deleted at
// the HIS stays in the app (AD-62 "Bản ghi bị xoá ở HIS không tự xoá trong app").

// --- Connection (AD-60) ------------------------------------------------------------------------------------------------

export type HisMapping = {
  id: 'a1' | 'lab' | 'uuid-pii';
  icon: 'IdcardOutlined' | 'ExperimentOutlined' | 'LockOutlined';
  title: string;
  subtitle: string;
  /** Only an Auditor may open it (AD-60 "chỉ Auditor xem"). */
  restricted: boolean;
};

export type HisConnection = {
  statusLabel: string;
  intervalLabel: string;
  lastSyncLabel: string;
  server: string;
  standard: string;
  primaryKey: string;
  certificateLabel: string;
  mappings: HisMapping[];
};

export function getHisConnection(): Promise<HisConnection> {
  return adminRequest(() => ({
    statusLabel: 'Đang kết nối',
    intervalLabel: 'Đồng bộ mỗi 30 phút',
    lastSyncLabel: 'Lần đồng bộ gần nhất 09:30 · 0 lỗi',
    server: 'his.bvdl.vn:8443',
    standard: 'HL7 FHIR R4',
    primaryKey: 'ma_benh_nhan',
    certificateLabel: 'Hết hạn 30/06/2027',
    mappings: [
      { id: 'a1', icon: 'IdcardOutlined', title: 'A1 · Hành chính', subtitle: '11 / 12 trường đã ánh xạ', restricted: false },
      { id: 'lab', icon: 'ExperimentOutlined', title: 'Cận lâm sàng 143–156', subtitle: '14 / 14 trường', restricted: false },
      { id: 'uuid-pii', icon: 'LockOutlined', title: 'Bảng ánh xạ UUID ↔ PII', subtitle: 'AES-256 · chỉ Auditor xem', restricted: true },
    ],
  }));
}

// --- Manual sync (AD-61) -----------------------------------------------------------------------------------------------

export type HisSyncScope = 'admin' | 'lab' | 'appointments';

export const HIS_SYNC_SCOPE_LABEL: Record<HisSyncScope, string> = {
  admin: 'Hành chính',
  lab: 'Cận lâm sàng',
  appointments: 'Lịch hẹn',
};

export type HisSyncRange = { from: string; to: string };

export const DEFAULT_HIS_SYNC_RANGE: HisSyncRange = { from: '17/10/2026', to: '18/10/2026' };

export const HIS_SYNC_TOTAL = 1310;
// ASSUMPTION [Unverified]: the SPEC only gives the mark 62% and "còn ~2 phút". A run of 3 minutes is the agent's choice, so that
// the mark of 812 records falls where "còn ~2 phút" reads.
export const HIS_SYNC_DURATION_MS = 180000;

// ASSUMPTION [Inference]: a fixed error rate of 14 in 812, so that at the mark of 812 records the numbers of the SPEC come out:
// 798 succeeded, 14 failed.
const FAILED_PER_MARK = 14;
const MARK_PROCESSED = 812;

type HisSyncProgress = { processed: number; success: number; failed: number; percent: number; remainingMinutes: number };

function progressFromProcessed(processed: number): HisSyncProgress {
  const failed = Math.floor((processed * FAILED_PER_MARK) / MARK_PROCESSED);
  return {
    processed,
    success: processed - failed,
    failed,
    percent: Math.round((processed * 100) / HIS_SYNC_TOTAL),
    remainingMinutes: Math.ceil((((HIS_SYNC_TOTAL - processed) / HIS_SYNC_TOTAL) * HIS_SYNC_DURATION_MS) / 60000),
  };
}

/** Pure: what a run shows after `elapsedMs`. 111600 ms gives 812 records, 62%, 798 succeeded, 14 failed, ~2 minutes left. */
export function computeHisSyncProgress(elapsedMs: number): HisSyncProgress {
  const processed = Math.min(HIS_SYNC_TOTAL, Math.floor((HIS_SYNC_TOTAL * Math.max(0, elapsedMs)) / HIS_SYNC_DURATION_MS));
  return progressFromProcessed(processed);
}

export type HisSyncJob = HisSyncProgress & {
  jobId: string;
  status: 'running' | 'completed' | 'stopped';
  range: HisSyncRange;
  scope: HisSyncScope[];
  total: number;
};

type JobStore = {
  jobId: string;
  range: HisSyncRange;
  scope: HisSyncScope[];
  startedAtMs: number;
  /** Records processed when the run was stopped; `null` while it was not. */
  stoppedAtProcessed: number | null;
};

let job: JobStore | null = null;
let jobCount = 0;

function readJob(store: JobStore): HisSyncJob {
  const base = { jobId: store.jobId, range: store.range, scope: [...store.scope], total: HIS_SYNC_TOTAL };

  if (store.stoppedAtProcessed !== null) {
    return { ...base, ...progressFromProcessed(store.stoppedAtProcessed), status: 'stopped', remainingMinutes: 0 };
  }

  const progress = computeHisSyncProgress(Date.now() - store.startedAtMs);
  if (progress.processed >= HIS_SYNC_TOTAL) {
    return { ...base, ...progress, status: 'completed' };
  }
  return { ...base, ...progress, status: 'running' };
}

/** `null` when no run was ever started. The store lives in this module, so leaving the screen and coming back shows the same run. */
export function getHisSyncJob(): Promise<HisSyncJob | null> {
  return adminRequest(
    () => (job ? readJob(job) : null),
    () => null,
  );
}

export function startHisSync(input: { range: HisSyncRange; scope: HisSyncScope[]; reason: string }): Promise<HisSyncJob> {
  return adminRequest(() => {
    const reason = input.reason.trim();
    if (reason === '') {
      throw new ApiError('Cần nhập lý do.', 400);
    }
    // Needs designer sign-off: the three messages below are the agent's wording.
    if (input.scope.length === 0) {
      throw new ApiError('Chọn ít nhất một phạm vi.', 422);
    }
    if (job && readJob(job).status === 'running') {
      throw new ApiError('Đang có một lần đồng bộ chạy.', 409);
    }

    jobCount += 1;
    job = { jobId: `his-sync-${jobCount}`, range: input.range, scope: [...input.scope], startedAtMs: Date.now(), stoppedAtProcessed: null };
    logAdminEvent({ action: 'Tạo', target: `Đồng bộ HIS thủ công ${input.range.from} – ${input.range.to}`, reason });
    return readJob(job);
  });
}

export function stopHisSync(input: { jobId: string; reason: string }): Promise<HisSyncJob> {
  return adminRequest(() => {
    const reason = input.reason.trim();
    if (reason === '') {
      throw new ApiError('Cần nhập lý do.', 400);
    }
    if (!job || job.jobId !== input.jobId || readJob(job).status !== 'running') {
      throw new ApiError('Không có lần đồng bộ đang chạy.', 409);
    }

    // Freezes the run at the number of records processed right now.
    job.stoppedAtProcessed = readJob(job).processed;
    logAdminEvent({ action: 'Sửa', target: `Dừng đồng bộ HIS ${job.jobId}`, reason });
    return readJob(job);
  });
}

/**
 * Dev only (`/dev/admin`): moves the start of the running job back by `ms`, so the progress can be seen without waiting.
 * It does nothing when no job runs. Synchronous, no log entry.
 */
export function advanceHisSyncForDev(ms: number): void {
  if (job && job.stoppedAtProcessed === null) {
    job.startedAtMs -= ms;
  }
}

// --- Sync log and conflicts (AD-62) ------------------------------------------------------------------------------------

export type SyncIssueKind = 'conflict' | 'schema' | 'network';
export type SyncIssueStatus = 'open' | 'kept' | 'resolved' | 'exhausted';

export type SyncIssue = {
  id: 'deleted-at-his' | 'schema-ma-bhyt' | 'network-lab';
  kind: SyncIssueKind;
  categoryLabel: string;
  title: string;
  detail: string;
  actionLabel: string;
  recordCount: number;
  status: SyncIssueStatus;
  attemptsUsed: number;
};

export type SyncLog = {
  runLabel: string;
  errorCount: number;
  issues: SyncIssue[];
};

/** Number of medical records in the app that belong to the record deleted at the HIS. A constant: nothing here lowers it. */
export const HIS_DELETED_RECORD_APP_COUNT = 3;

// ASSUMPTION [Inference]: the SPEC gives the total 14 and the counts 11 (network) and 1 (conflict) only; the 2 records of the
// schema problem are 14 - 11 - 1.
function initialIssues(): SyncIssue[] {
  return [
    {
      id: 'deleted-at-his',
      kind: 'conflict',
      categoryLabel: 'Xung đột',
      title: 'Bản ghi đã xoá ở HIS',
      detail: `DL-2025-1••342 · có ${HIS_DELETED_RECORD_APP_COUNT} bệnh án trong app`,
      actionLabel: 'Giữ trong app',
      recordCount: 1,
      status: 'open',
      attemptsUsed: 0,
    },
    {
      id: 'schema-ma-bhyt',
      kind: 'schema',
      categoryLabel: 'Schema',
      title: 'Schema thay đổi',
      detail: 'Trường ma_bhyt đổi độ dài 15 → 10',
      actionLabel: 'Cần cập nhật ánh xạ',
      recordCount: 2,
      status: 'open',
      attemptsUsed: 0,
    },
    {
      id: 'network-lab',
      kind: 'network',
      categoryLabel: 'Mạng',
      title: 'Hết thời gian chờ',
      detail: '11 bản ghi cận lâm sàng',
      actionLabel: 'Thử lại',
      recordCount: 11,
      status: 'open',
      attemptsUsed: 0,
    },
  ];
}

let issues: SyncIssue[] = initialIssues();
let retryRunning = false;

function snapshotLog(): SyncLog {
  const errorCount = issues
    .filter((issue) => issue.status === 'open' || issue.status === 'exhausted')
    .reduce((sum, issue) => sum + issue.recordCount, 0);
  return { runLabel: 'Lần chạy 06:00', errorCount, issues: issues.map((issue) => ({ ...issue })) };
}

function findIssue(id: SyncIssue['id']): SyncIssue {
  const issue = issues.find((item) => item.id === id);
  if (!issue) {
    throw new ApiError('Không tìm thấy mục.', 404);
  }
  return issue;
}

export function getSyncLog(): Promise<SyncLog> {
  return adminRequest(snapshotLog, () => ({ runLabel: 'Lần chạy 06:00', errorCount: 0, issues: [] }));
}

/**
 * "Giữ trong app": marks the conflict as kept. The medical records stay as they are (still `HIS_DELETED_RECORD_APP_COUNT`);
 * no record is deleted or changed. Not a reason-mandatory action, so the log entry has no reason.
 */
export function keepDeletedRecordInApp(issueId: 'deleted-at-his'): Promise<SyncLog> {
  return adminRequest(() => {
    const issue = findIssue(issueId);
    if (issue.kind !== 'conflict' || issue.status !== 'open') {
      throw new ApiError('Không thể giữ mục này.', 409);
    }

    issue.status = 'kept';
    logAdminEvent({ action: 'Sửa', target: 'HIS · DL-2025-1••342 giữ trong app' });
    return snapshotLog();
  });
}

/**
 * Retries the 11 laboratory records with `withRetry` (3 attempts, backoff). `onAttempt` gets 1, 2, 3 for "lần n/3".
 * ASSUMPTION [Inference]: the first attempt of every run times out (a flaky network) and the second one succeeds, so the retry
 * can be seen; the `fail` scenario makes every attempt fail. After the last failed attempt the issue is `exhausted` and cannot
 * be retried again: it needs manual handling.
 */
export async function retrySyncIssue(issueId: 'network-lab', onAttempt?: (attempt: number) => void): Promise<SyncLog> {
  const issue = findIssue(issueId);
  if (issue.kind !== 'network' || issue.status !== 'open' || retryRunning) {
    throw new ApiError('Không thể thử lại mục này.', 409);
  }

  retryRunning = true;
  let calls = 0;
  const attemptOnce = () =>
    adminRequest(() => {
      calls += 1;
      if (calls === 1) {
        throw new ApiError('Hết thời gian chờ.', 504);
      }
      issue.status = 'resolved';
      issue.attemptsUsed = calls;
      logAdminEvent({ action: 'Sửa', target: `HIS · thử lại ${issue.recordCount} bản ghi cận lâm sàng thành công` });
      return snapshotLog();
    });

  try {
    return await withRetry(attemptOnce, { onAttempt });
  } catch (error) {
    const attempts = error instanceof RetryExhaustedError ? error.attempts : 0;
    issue.status = 'exhausted';
    issue.attemptsUsed = attempts;
    logAdminEvent({ action: 'Sửa', target: `HIS · thử lại ${issue.recordCount} bản ghi cận lâm sàng thất bại sau ${attempts} lần` });
    throw error;
  } finally {
    retryRunning = false;
  }
}

/** Dev only (`/dev/admin`): puts the store back to the example data. */
export function resetHisMock(): void {
  job = null;
  jobCount = 0;
  issues = initialIssues();
  retryRunning = false;
}
