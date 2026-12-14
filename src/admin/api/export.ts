import { logAdminEvent } from '@/admin/api/audit';
import { adminRequest } from '@/admin/api/scenario';
import { ApiError } from '@/shared/api/client';

// ASSUMPTION: the backend has not published a contract yet (B2), so the export and compliance APIs of the admin app are
// mocks. The numbers (412 records, 171 / 183 variables, three PII findings, the deletion request, the three reports) are the
// example data of AD-63 to AD-66 in the design; they are fictional, with no real name or phone number. Every function goes
// through `adminRequest`, so the `fail` and `empty` scenarios of `/dev/admin` reach these screens too. Every write calls
// `logAdminEvent` INSIDE its `adminRequest` callback and only after all checks passed, so a refused write leaves no log entry
// (the one deliberate exception: a blocked export logs the block and then throws, see `submitExportForReview`). This module
// has no function that deletes a clinical record or a system log: see `planDeletion`.

// --- Research dataset export (AD-63, AD-64) -------------------------------------------------------------------------------

export type ExportCheck = {
  id: 'a1-removed' | 'notes-no-pii' | 'iso-utc' | 'exif-stripped';
  label: string;
  state: 'pass' | 'fail';
};

export type ExportDraft = {
  stepLabel: string;
  project: string;
  recordCount: number;
  recordsLabel: string;
  variablesLabel: string;
  identity: string;
  checks: ExportCheck[];
  submitted: boolean;
};

export type PiiFinding = {
  id: string;
  field: string;
  recordRef: string;
  kind: 'phone' | 'name' | 'gps';
  kindLabel: string;
};

export type ExportBlock = {
  findings: PiiFinding[];
  flaggedRecordCount: number;
  auditorNotified: boolean;
};

export type AuditorNotice = {
  id: string;
  message: string;
  findingCount: number;
};

/** Thrown by `submitExportForReview` when the scan at submit time finds PII. The request is NOT created. */
export class ExportBlockedError extends Error {
  readonly findings: PiiFinding[];

  constructor(findings: PiiFinding[]) {
    super('Phát hiện thông tin định danh trong dữ liệu.');
    this.name = 'ExportBlockedError';
    this.findings = findings;
  }
}

const TOTAL_RECORDS = 412;

const CHECK_LABELS: Record<ExportCheck['id'], string> = {
  'a1-removed': 'Đã loại bỏ toàn bộ phần A1 Hành chính',
  'notes-no-pii': 'Không còn họ tên, SĐT, BHYT trong ghi chú',
  'iso-utc': 'Ngày giờ chuẩn ISO 8601 UTC',
  'exif-stripped': 'Ảnh đã xoá EXIF và vị trí',
};

const CHECK_ORDER: ExportCheck['id'][] = ['a1-removed', 'notes-no-pii', 'iso-utc', 'exif-stripped'];

const SEEDED_FINDINGS: readonly PiiFinding[] = [
  { id: 'pii-1', field: 'ghi_chu_kham', recordRef: 'HS 00398', kind: 'phone', kindLabel: 'Chuỗi giống số điện thoại' },
  { id: 'pii-2', field: 'mo_ta_dot_truoc', recordRef: 'HS 00271', kind: 'name', kindLabel: 'Chuỗi giống họ tên' },
  { id: 'pii-3', field: 'anh_san_phu', recordRef: 'HS 00412', kind: 'gps', kindLabel: 'Ảnh còn dữ liệu vị trí' },
];

type PiiScenario = 'clean' | 'pii';

// Dev switch that seeds the three findings into the mock dataset (set from `/dev/admin`).
let piiScenario: PiiScenario = 'clean';
let scanned = false;
let submitted = false;
const excludedRecordRefs = new Set<string>();
let auditorNotices: AuditorNotice[] = [];
let noticeCount = 0;

export function setExportPiiScenario(next: PiiScenario): void {
  piiScenario = next;
}

export function getExportPiiScenario(): PiiScenario {
  return piiScenario;
}

function currentFindings(): PiiFinding[] {
  if (piiScenario !== 'pii') {
    return [];
  }
  return SEEDED_FINDINGS.filter((finding) => !excludedRecordRefs.has(finding.recordRef));
}

function buildDraft(): ExportDraft {
  const recordCount = TOTAL_RECORDS - excludedRecordRefs.size;
  // The checks stay green until a scan has run (at submit time); only then can one fail.
  const findings = scanned ? currentFindings() : [];
  const hasTextPii = findings.some((finding) => finding.kind === 'phone' || finding.kind === 'name');
  const hasGps = findings.some((finding) => finding.kind === 'gps');

  return {
    stepLabel: 'Bước 2/3 · Kiểm tra Zero-PII',
    project: 'CSU-2026',
    recordCount,
    recordsLabel: `${recordCount} · mày đay mạn`,
    variablesLabel: '171 / 183 (bỏ A1)',
    identity: 'patient_uuid (UUIDv4)',
    checks: CHECK_ORDER.map((id) => ({
      id,
      label: CHECK_LABELS[id],
      state: (id === 'notes-no-pii' && hasTextPii) || (id === 'exif-stripped' && hasGps) ? 'fail' : 'pass',
    })),
    submitted,
  };
}

export function getExportDraft(): Promise<ExportDraft> {
  return adminRequest(buildDraft);
}

export function submitExportForReview(input: { reason: string; signed: true }): Promise<{ requestId: string }> {
  return adminRequest(() => {
    const reason = input.reason.trim();
    if (reason === '') {
      throw new ApiError('Cần nhập lý do.', 400);
    }
    if (submitted) {
      throw new ApiError('Yêu cầu xuất đã được gửi duyệt.', 409);
    }

    // The authoritative PII scan runs here, at submit time.
    scanned = true;
    const findings = currentFindings();
    if (findings.length > 0) {
      logAdminEvent({ action: 'Xuất', target: 'Dataset CSU-2026 · chặn xuất do phát hiện PII', reason });
      noticeCount += 1;
      auditorNotices = [
        ...auditorNotices,
        { id: `notice-${noticeCount}`, message: 'Dataset CSU-2026 bị chặn xuất do phát hiện PII.', findingCount: findings.length },
      ];
      throw new ExportBlockedError(findings);
    }

    submitted = true;
    logAdminEvent({ action: 'Xuất', target: 'Dataset CSU-2026 · gửi duyệt xuất', reason });
    // ASSUMPTION: a fake request id.
    return { requestId: 'exp-0001' };
  });
}

export function getExportBlock(): Promise<ExportBlock> {
  return adminRequest(() => {
    const findings = currentFindings();
    return {
      findings,
      flaggedRecordCount: new Set(findings.map((finding) => finding.recordRef)).size,
      auditorNotified: auditorNotices.length > 0,
    };
  });
}

export function excludeFlaggedRecordsAndRescan(): Promise<ExportDraft> {
  return adminRequest(() => {
    const findings = currentFindings();
    for (const finding of findings) {
      excludedRecordRefs.add(finding.recordRef);
    }
    scanned = true;
    const count = new Set(findings.map((finding) => finding.recordRef)).size;
    logAdminEvent({ action: 'Sửa', target: `Dataset CSU-2026 · loại ${count} hồ sơ có PII và kiểm tra lại` });
    return buildDraft();
  });
}

export function cancelExportRequest(): Promise<void> {
  return adminRequest(() => {
    logAdminEvent({ action: 'Xuất', target: 'Dataset CSU-2026 · huỷ yêu cầu xuất' });
    scanned = false;
    excludedRecordRefs.clear();
  });
}

// ASSUMPTION: the admin app has no Auditor screen; this store only proves that the "báo cho Auditor" event of AD-64 was
// created. The dev screen reads the count.
export function listAuditorNotices(): Promise<AuditorNotice[]> {
  return adminRequest(() => [...auditorNotices]);
}

// --- Data deletion request (AD-65) ----------------------------------------------------------------------------------------

export type DeletionScopeMode = 'delete' | 'anonymize' | 'retain';

export type DeletionScopeItem = {
  id: 'account-pii' | 'lesion-photos' | 'clinical-records' | 'system-logs';
  label: string;
  mode: DeletionScopeMode;
  note: string | null;
};

export type DeletionOutcome = {
  deleted: string[];
  anonymized: string[];
  retained: string[];
};

// ASSUMPTION [Inference]: the SPEC writes "Nhật ký hệ thống không bị xoá." on the info line; it is part of the model so the
// rule lives in one place. The scope is fixed and waits for the BA (SPEC "Điểm cần lưu ý"); nothing lets a caller change it.
export const DELETION_SCOPE: readonly DeletionScopeItem[] = [
  { id: 'account-pii', label: 'Tài khoản và PII trong app', mode: 'delete', note: null },
  { id: 'lesion-photos', label: 'Ảnh tổn thương', mode: 'delete', note: null },
  {
    id: 'clinical-records',
    label: 'Bệnh án lâm sàng',
    mode: 'anonymize',
    note: 'Phải lưu theo quy định hồ sơ bệnh án — chỉ ẩn danh hoá',
  },
  { id: 'system-logs', label: 'Nhật ký hệ thống', mode: 'retain', note: 'Nhật ký hệ thống không bị xoá.' },
];

/**
 * Pure: groups the ids of a scope by what happens to them. It is the guard of the AD-65 rule: clinical records are only
 * anonymized and system logs are never deleted, so a scope that deletes either one throws.
 */
export function planDeletion(scope: readonly DeletionScopeItem[]): DeletionOutcome {
  const outcome: DeletionOutcome = { deleted: [], anonymized: [], retained: [] };
  for (const item of scope) {
    if (item.mode === 'delete' && (item.id === 'clinical-records' || item.id === 'system-logs')) {
      throw new Error(`Không được xoá "${item.label}".`);
    }
    if (item.mode === 'delete') {
      outcome.deleted.push(item.id);
    } else if (item.mode === 'anonymize') {
      outcome.anonymized.push(item.id);
    } else {
      outcome.retained.push(item.id);
    }
  }
  return outcome;
}

export type DeletionRequest = {
  requestId: string;
  patientRef: string;
  lawLabel: string;
  daysLeft: number;
  submittedLabel: string;
  scope: readonly DeletionScopeItem[];
  status: 'pending' | 'processed' | 'rejected';
  outcome: DeletionOutcome | null;
  resolutionReason: string | null;
};

function initialDeletionRequest(): DeletionRequest {
  return {
    requestId: 'del-5e02b17',
    patientRef: 'BN 5e02…b17',
    // [Unverified]: the law's name is the design's wording, not checked against the legal text.
    lawLabel: 'Luật 91/2025/QH15',
    // ASSUMPTION: a constant of the design, not computed from a date.
    daysLeft: 9,
    submittedLabel: 'Gửi 08/10/2026 qua app bệnh nhân',
    scope: DELETION_SCOPE,
    status: 'pending',
    outcome: null,
    resolutionReason: null,
  };
}

let deletionRequest: DeletionRequest = initialDeletionRequest();

export function getDeletionRequest(): Promise<DeletionRequest> {
  return adminRequest(() => deletionRequest);
}

function checkPending(input: { requestId: string; reason: string }): string {
  const reason = input.reason.trim();
  if (reason === '') {
    throw new ApiError('Cần nhập lý do.', 400);
  }
  if (input.requestId !== deletionRequest.requestId) {
    throw new ApiError('Không tìm thấy yêu cầu xoá.', 404);
  }
  if (deletionRequest.status !== 'pending') {
    throw new ApiError('Yêu cầu đã được xử lý.', 409);
  }
  return reason;
}

export function processDeletionRequest(input: { requestId: string; reason: string }): Promise<DeletionRequest> {
  return adminRequest(() => {
    const reason = checkPending(input);
    // The scope comes from the constant; no parameter changes it.
    const outcome = planDeletion(DELETION_SCOPE);
    deletionRequest = { ...deletionRequest, status: 'processed', outcome, resolutionReason: reason };
    logAdminEvent({
      action: 'Xoá',
      target: `Yêu cầu xoá ${deletionRequest.patientRef}: xoá ${outcome.deleted.length} nhóm, ẩn danh hoá ${outcome.anonymized.length}, giữ nhật ký`,
      reason,
    });
    return deletionRequest;
  });
}

export function rejectDeletionRequest(input: { requestId: string; reason: string }): Promise<DeletionRequest> {
  return adminRequest(() => {
    const reason = checkPending(input);
    deletionRequest = { ...deletionRequest, status: 'rejected', resolutionReason: reason };
    logAdminEvent({ action: 'Sửa', target: `Từ chối yêu cầu xoá ${deletionRequest.patientRef}`, reason });
    return deletionRequest;
  });
}

// --- Periodic reports (AD-66) -----------------------------------------------------------------------------------------------

export type ComplianceReport = {
  id: string;
  title: string;
  meta: string;
  status: 'sent' | 'draft' | 'locked';
  statusLabel: string;
};

function initialReports(): ComplianceReport[] {
  // "Bộ Y tế" is the design's wording, [Unverified].
  return [
    { id: 'rep-q3-2026', title: 'Báo cáo quý III/2026 · Bộ Y tế', meta: 'Đã gửi 05/10 · ký số', status: 'sent', statusLabel: 'Đã gửi' },
    { id: 'rep-irb-csu', title: 'Báo cáo HĐ Đạo đức · CSU-2026', meta: 'Hạn 31/10', status: 'draft', statusLabel: 'Bản nháp' },
    { id: 'rep-q4-2026', title: 'Báo cáo quý IV/2026 · Bộ Y tế', meta: 'Mở từ 01/01/2027', status: 'locked', statusLabel: 'Chưa mở' },
  ];
}

let reports: ComplianceReport[] = initialReports();
let draftCount = 0;

export function listComplianceReports(): Promise<{ items: ComplianceReport[] }> {
  return adminRequest(
    () => ({ items: [...reports] }),
    () => ({ items: [] }),
  );
}

export function createComplianceReportDraft(): Promise<ComplianceReport> {
  return adminRequest(() => {
    draftCount += 1;
    // Needs designer sign-off: the design draws no flow to create a report, so the title and the line are the agent's.
    const report: ComplianceReport = {
      id: `rep-new-${draftCount}`,
      title: 'Báo cáo mới',
      meta: 'Chưa có hạn',
      status: 'draft',
      statusLabel: 'Bản nháp',
    };
    reports = [...reports, report];
    logAdminEvent({ action: 'Tạo', target: 'Báo cáo tuân thủ mới (nháp)' });
    return report;
  });
}

// --- Dev ------------------------------------------------------------------------------------------------------------------

/** Puts every store back to its first data, including the Auditor notices. Only the dev screen calls it. */
export function resetExportMock(): void {
  piiScenario = 'clean';
  scanned = false;
  submitted = false;
  excludedRecordRefs.clear();
  auditorNotices = [];
  noticeCount = 0;
  deletionRequest = initialDeletionRequest();
  reports = initialReports();
  draftCount = 0;
}
