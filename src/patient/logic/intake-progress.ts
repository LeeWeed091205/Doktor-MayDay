import type { IntakeDraft } from '@/patient/api/intake';
import { assessRisk } from '@/patient/logic/risk';
import { getApiBaseUrl } from '@/shared/api/client';
import { getCurrentSession } from '@/shared/auth/session';

export type IntakeStep =
  | 'identity'
  | 'admin'
  | 'account'
  | 'lesion-type'
  | 'photos'
  | 'duration'
  | 'compare'
  | 'triggers'
  | 'history'
  | 'risk';

const NAMES: Record<IntakeStep, string> = {
  identity: 'ĐỊNH DANH',
  admin: 'HÀNH CHÍNH',
  account: 'TẠO TÀI KHOẢN',
  'lesion-type': 'LOẠI TỔN THƯƠNG',
  photos: 'ẢNH TỔN THƯƠNG',
  duration: 'CÂU PHÂN NHÁNH',
  compare: 'ĐỐI CHIẾU ẢNH',
  triggers: 'DỊ NGUYÊN',
  history: 'TIỀN SỬ',
  risk: 'ĐÁNH GIÁ',
};

/** G5: with a backend and nobody signed in, the intake is a registration that ends at the account step. */
export function registersAccount(): boolean {
  return Boolean(getApiBaseUrl()) && !getCurrentSession();
}

/**
 * The screens this patient really goes through, in order. The header counts on this list alone, so the step number, the total
 * and the bar always follow the real path: the optional screens (photo comparison, risk warning) are counted only when they
 * will be shown.
 */
export function intakeSteps(draft: IntakeDraft): IntakeStep[] {
  if (registersAccount()) return ['identity', 'admin', 'account'];
  const steps: IntakeStep[] = ['identity', 'admin', 'lesion-type', 'photos', 'duration'];
  // The comparison is shown for a HIS patient with an earlier photo; the duration screen records when there is none.
  if (draft.fromHis && draft.hasPreviousPhoto !== false) steps.push('compare');
  steps.push('triggers', 'history');
  if (assessRisk(draft).high) steps.push('risk');
  return steps;
}

/** Header line ("BƯỚC 2/7 · ẢNH TỔN THƯƠNG") and the share of the bar for a screen: the steps done, this one included. */
export function intakeProgress(step: IntakeStep, draft: IntakeDraft): { step: string; progress: number } {
  const steps = intakeSteps(draft);
  const position = Math.max(steps.indexOf(step), 0) + 1;
  return { step: `BƯỚC ${position}/${steps.length} · ${NAMES[step]}`, progress: position / steps.length };
}
