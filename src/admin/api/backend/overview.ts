import type { Overview } from '@/admin/api/overview';
import * as adminService from '@/shared/api/services/admin';
import * as formTemplateService from '@/shared/api/services/form-template';
import * as medicalRecordsService from '@/shared/api/services/medical-records';

// 6.13: AD-10 "Tổng quan" from the backend. It has no overview API, so the figures are the totals of four lists, each asked for
// one row (`page_size: 1`) because only the total is read. What the backend does not know (doctors online, anaphylaxis
// alerts, HIS errors, failed sign-ins) has no row here.

const pad = (value: number) => String(value).padStart(2, '0');

/** "Hôm nay, 20/12/2026" from the device clock. */
function todayLabel(now: Date): string {
  return `Hôm nay, ${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()}`;
}

export async function getOverview(): Promise<Overview> {
  const [patients, staff, pendingRecords, templates] = await Promise.all([
    adminService.listPatients({ query: { page: 1, page_size: 1 } }),
    adminService.listStaff({ query: { page: 1, page_size: 1 } }),
    medicalRecordsService.listMedicalRecords({ query: { status: 'pending', page: 1, size: 1 } }),
    formTemplateService.listTemplates({ query: { is_active: true, page: 1, limit: 1 } }),
  ]);

  return {
    live: true,
    dateLabel: todayLabel(new Date()),
    statusLine: 'Số liệu hệ thống',
    stats: [
      { label: 'Bệnh nhân', value: patients.total_items ?? 0 },
      { label: 'Nhân viên', value: staff.total_items ?? 0 },
      { label: 'Hồ sơ chờ xử lý', value: pendingRecords.totalElements ?? 0 },
      { label: 'Template đang dùng', value: templates.total_elements ?? 0 },
    ],
    attention: [],
  };
}
