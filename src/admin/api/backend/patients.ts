import type { PatientListItem, PatientPii } from '@/admin/api/users';
import { ApiError } from '@/shared/api/client';
import type { AdminPatientSummaryResponse } from '@/shared/api/generated/schema';
import * as adminService from '@/shared/api/services/admin';

// A4 "Bệnh nhân" on the backend (task 2.3). The screen stays anonymous: the list shows `BN-<person_id>`, a masked phone and a
// masked insurance number; the name comes only from `revealPatientPii`, after a reason.

/** "0912345678" -> "0912 ••• 678". Fewer than 7 digits is masked whole. */
export function maskPhone(phone: string | null | undefined): string {
  const digits = (phone ?? '').replace(/\D/g, '');
  if (digits.length < 7) {
    return digits === '' ? '—' : '•••';
  }
  return `${digits.slice(0, 4)} ••• ${digits.slice(-3)}`;
}

/** "DN4010123456789" -> "DN40••••789": the first 4 and the last 3 characters stay. */
function maskMiddle(text: string | null | undefined): string {
  const value = (text ?? '').trim();
  if (value === '') {
    return '—';
  }
  if (value.length <= 7) {
    return '•••';
  }
  return `${value.slice(0, 4)}••••${value.slice(-3)}`;
}

function toListItem(dto: AdminPatientSummaryResponse): PatientListItem {
  const id = String(dto.person_id ?? '');
  return {
    patientUuid: id,
    shortUuid: `BN-${id}`,
    // The backend has no patient status: every patient it returns is followed.
    status: 'active',
    statusLabel: 'Đang theo dõi',
    hisMasked: maskMiddle(dto.health_insurance_number),
    phoneMasked: maskPhone(dto.phone_number),
  };
}

/** `query` is sent as `keyword`: the backend matches the name, the phone number and the HIS code. */
export async function listPatients(query: string): Promise<{ total: number; items: PatientListItem[] }> {
  const keyword = query.trim();
  const page = await adminService.listPatients({ query: { keyword: keyword === '' ? undefined : keyword, page_size: 100 } });
  const items = (page.items ?? []).map(toListItem);
  return { total: page.total_items ?? items.length, items };
}

/** The reason is checked here (the backend does not take one) and logged by the caller. */
export async function revealPatientPii(patientUuid: string, reason: string): Promise<PatientPii> {
  if (reason.trim() === '') {
    throw new ApiError('Cần nhập lý do.', 400);
  }
  const dto = await adminService.getPatient({ params: { person_id: Number(patientUuid) } });
  return {
    patientUuid,
    fullName: dto.full_name ?? '',
    phone: dto.phone_number ?? '',
    hisCode: dto.health_insurance_number ?? '',
  };
}
