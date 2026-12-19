import * as backendOverview from '@/admin/api/backend/overview';
import { adminRequest } from '@/admin/api/scenario';
import { getApiBaseUrl } from '@/shared/api/client';
import type { AntIconName } from '@/shared/components/icons/ant-icon-paths';

// ASSUMPTION (B2): the backend has not published a contract, so this is a mock. The numbers and names are the example data
// of AD-10 to AD-14 in the design; they are fictional. Patients appear only as a shortened patient_uuid ("BN 7f3a…c21"),
// never by name or phone.

/** Screens the dashboard can open. `/admin/users` is a placeholder until admin-manage replaces it. */
export type AdminHref = '/admin/users' | '/admin/quality' | '/admin/safety' | '/admin/anomalies' | '/admin/cdss';

// --- AD-10 Dashboard ---------------------------------------------------------------------------------------------

/** Tint of the 40 px tile of an attention row (AD-10 gives each row its own). */
export type AttentionTone = 'amber' | 'red' | 'yellow' | 'purple';

export type AttentionItem = {
  id: 'pending-doctors' | 'anaphylaxis' | 'his-sync' | 'failed-logins';
  /** Shown in the tile instead of an icon (the "3" of the pending doctors). */
  count?: number;
  icon?: AntIconName;
  tone: AttentionTone;
  title: string;
  detail: string;
  /** `null`: the row is shown but leads nowhere. */
  target: AdminHref | null;
};

export type Overview = {
  /** True for the figures of the backend (6.13): the screen then leaves out what only the mock has (bell, "Cần xử lý", links). */
  live?: boolean;
  dateLabel: string;
  statusLine: string;
  /** The tiles on the purple card. */
  stats: { label: string; value: number }[];
  /** The mock's open alerts; absent with the backend, which has none. */
  bellCount?: number;
  attention: AttentionItem[];
};

function overviewData(): Overview {
  // ASSUMPTION [Inference]: AD-10 draws no entry to AD-11 and AD-13, so the targets below are the agent's choice:
  // pending doctors -> users, anaphylaxis -> safety, HIS sync -> quality, failed logins -> anomalies.
  return {
    // ASSUMPTION: the date is the fixed one of the design, not the device clock.
    dateLabel: 'Hôm nay, 18/10/2026',
    statusLine: 'Hệ thống hoạt động bình thường',
    stats: [
      { label: 'BN active', value: 1284 },
      { label: 'BA mới', value: 37 },
      { label: 'BS online', value: 12 },
    ],
    bellCount: 4,
    attention: [
      {
        id: 'pending-doctors',
        count: 3,
        tone: 'amber',
        title: 'Tài khoản bác sĩ chờ duyệt',
        detail: 'Gửi từ 16/10',
        target: '/admin/users',
      },
      {
        id: 'anaphylaxis',
        icon: 'WarningFilled',
        tone: 'red',
        title: '2 cảnh báo phản vệ trong 24h',
        detail: 'Đã chuyển bác sĩ trực',
        target: '/admin/safety',
      },
      {
        id: 'his-sync',
        icon: 'SyncOutlined',
        tone: 'yellow',
        title: 'Đồng bộ HIS lỗi 14 bản ghi',
        detail: 'Lần chạy 06:00',
        target: '/admin/quality',
      },
      {
        id: 'failed-logins',
        icon: 'SafetyCertificateOutlined',
        tone: 'purple',
        title: '5 lần đăng nhập sai liên tiếp',
        detail: 'Tài khoản bs.minh · 07:41',
        target: '/admin/anomalies',
      },
    ],
  };
}

/** AD-10. The `empty` scenario returns the same overview with nothing to handle. */
export function getOverview(): Promise<Overview> {
  if (getApiBaseUrl()) return backendOverview.getOverview();
  return adminRequest(overviewData, () => ({ ...overviewData(), attention: [] }));
}

// --- AD-11 Data quality ------------------------------------------------------------------------------------------

export type QualityRate = { percent: number; delta: number };
export type QualityLine = { label: string; percent: number };

export type DataQuality = {
  rangeLabel: string;
  missing: QualityRate;
  invalid: QualityRate;
  bySection: QualityLine[];
  topFields: QualityLine[];
};

function dataQualityData(): DataQuality {
  return {
    rangeLabel: '7 ngày qua',
    missing: { percent: 4.8, delta: -0.6 },
    invalid: { percent: 2.1, delta: 0.3 },
    bySection: [
      { label: 'A · Hành chính', percent: 1 },
      { label: 'B2 · Bệnh cảnh hiện tại', percent: 6 },
      { label: 'B3 · Tiền sử', percent: 9 },
      { label: 'B4 · Khám', percent: 12 },
      { label: 'C · Cận lâm sàng', percent: 18 },
    ],
    topFields: [
      { label: 'ket_qua_ige_toan_phan', percent: 22 },
      { label: 'test_lanh_ket_qua', percent: 17 },
      { label: 'uas7_tuan_truoc', percent: 11 },
    ],
  };
}

/** AD-11. A quality report always has figures, so `empty` returns the same data. */
export function getDataQuality(): Promise<DataQuality> {
  return adminRequest(dataQualityData, dataQualityData);
}

// --- AD-12 Safety, last 24 hours -----------------------------------------------------------------------------------

export type SafetyLevel = 'CRITICAL' | 'RED' | 'EARLY';

export type SafetyItem = {
  id: string;
  level: SafetyLevel;
  title: string;
  /** "BN 7f3a…c21": the patient_uuid, shortened. */
  patientRef: string;
  statusLine: string;
  /** The status line is red and bold when nobody has taken the alert yet (the RED row of the design). */
  urgent?: boolean;
};

export type Safety24h = {
  updatedAt: string;
  counts: Record<SafetyLevel, number>;
  items: SafetyItem[];
};

function safetyData(): Safety24h {
  return {
    updatedAt: '09:40',
    counts: { CRITICAL: 2, RED: 5, EARLY: 11 },
    items: [
      {
        id: 'critical-step0',
        level: 'CRITICAL',
        title: 'Bước 0 dương tính',
        patientRef: 'BN 7f3a…c21',
        statusLine: 'Đã gọi hotline · BS. An nhận 09:12',
      },
      {
        id: 'critical-b4',
        level: 'CRITICAL',
        title: 'B.4 họng–thanh quản',
        patientRef: 'BN 2b91…0ae',
        statusLine: 'BS. Lan nhận 07:55',
      },
      {
        id: 'red-step3',
        level: 'RED',
        title: 'Nguy cơ cao Bước 3',
        patientRef: 'BN 91cd…44f',
        statusLine: 'Chờ nhận · 14 phút',
        urgent: true,
      },
      {
        id: 'early-uas7',
        level: 'EARLY',
        title: 'UAS7 tăng 2 tuần liên tiếp',
        patientRef: 'BN 5e02…b17',
        statusLine: 'Đã thông báo bác sĩ',
      },
    ],
  };
}

/** AD-12. The `empty` scenario returns no alerts and zero counts. */
export function getSafety24h(): Promise<Safety24h> {
  return adminRequest(safetyData, () => ({
    ...safetyData(),
    counts: { CRITICAL: 0, RED: 0, EARLY: 0 },
    items: [],
  }));
}

// --- AD-13 CDSS and research KPIs (P2) ------------------------------------------------------------------------------

export type EndotypeShare = { label: string; percent: number };

export type CdssKpi = {
  monthLabel: string;
  alertRate: { percent: number; records: number };
  falsePositive: { percent: number };
  endotypes: EndotypeShare[];
  edgeCv: { total: number; passed: number; blurry: number; wrongArea: number };
};

function cdssData(): CdssKpi {
  return {
    monthLabel: 'Tháng 10/2026',
    alertRate: { percent: 8.4, records: 412 },
    falsePositive: { percent: 12 },
    endotypes: [
      { label: 'Type I', percent: 58 },
      { label: 'Type IIb', percent: 27 },
      { label: 'Chưa phân', percent: 15 },
    ],
    edgeCv: { total: 1274, passed: 1032, blurry: 166, wrongArea: 76 },
  };
}

/** AD-13. KPIs always have figures, so `empty` returns the same data. */
export function getCdssKpi(): Promise<CdssKpi> {
  return adminRequest(cdssData, cdssData);
}

// --- AD-14 Unusual activity ------------------------------------------------------------------------------------------

/** Tint of the 32 px tile of an anomaly card. */
export type AnomalyTone = 'purple' | 'red' | 'amber' | 'cyan';

export type AnomalyItem = {
  /** Stable: admin-core-04 matches these ids to the audit log entries. */
  id: 'failed-login-bs-minh' | 'export-ncv-quang' | 'pii-after-hours-bs-hoa' | 'new-location-tran-thu-ha';
  icon: AntIconName;
  tone: AnomalyTone;
  title: string;
  detail: string;
  statusLabel: string;
  state: 'open' | 'handled';
};

export type AnomalyList = {
  openCount: number;
  items: AnomalyItem[];
};

function anomaliesData(): AnomalyList {
  return {
    openCount: 4,
    items: [
      {
        id: 'failed-login-bs-minh',
        icon: 'LockOutlined',
        tone: 'purple',
        title: '5 lần đăng nhập sai',
        detail: 'bs.minh · 07:31–07:41 · 1 IP',
        statusLabel: 'Khoá tạm 15 phút',
        state: 'open',
      },
      {
        id: 'export-ncv-quang',
        icon: 'ExportOutlined',
        tone: 'red',
        title: 'Xuất 240 bệnh án trong 3 phút',
        detail: 'ncv.quang · 02:14 · ngoài giờ',
        statusLabel: 'Đã tạm dừng quyền xuất',
        state: 'open',
      },
      {
        id: 'pii-after-hours-bs-hoa',
        icon: 'ClockCircleOutlined',
        tone: 'amber',
        title: 'Truy cập PII ngoài giờ',
        detail: 'bs.hoa · 23:52 · 6 hồ sơ',
        statusLabel: 'Chờ xem xét',
        state: 'open',
      },
      {
        id: 'new-location-tran-thu-ha',
        icon: 'GlobalOutlined',
        tone: 'cyan',
        title: 'Đăng nhập từ vị trí mới',
        detail: 'tran.thu.ha · TP.HCM',
        statusLabel: 'Chờ xác nhận',
        state: 'open',
      },
    ],
  };
}

/** AD-14. The `empty` scenario returns no alerts. */
export function listAnomalies(): Promise<AnomalyList> {
  return adminRequest(anomaliesData, () => ({ openCount: 0, items: [] }));
}
