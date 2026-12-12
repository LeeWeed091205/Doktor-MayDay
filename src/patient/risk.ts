import type { ConditionId, IntakeDraft } from '@/api/patient-intake';

export type RiskAssessment = {
  high: boolean;
  /** One line per ground, worded for the patient ("Tiền sử phản vệ với tôm biển"). */
  reasons: string[];
};

/** The conditions of BN-18, in the order the design lists them. */
export const CONDITIONS: readonly { id: ConditionId; label: string }[] = [
  { id: 'asthma', label: 'Hen phế quản' },
  { id: 'copd', label: 'COPD' },
  { id: 'rhinitis', label: 'Viêm mũi dị ứng' },
  { id: 'cardio', label: 'Bệnh tim mạch' },
  { id: 'syncope', label: 'Ngất / choáng tái diễn' },
  { id: 'mast', label: 'Rối loạn tế bào mast' },
  { id: 'eczema', label: 'Viêm da cơ địa' },
  { id: 'none', label: 'Không có' },
];

// ASSUMPTION [Unverified]: BN-19 says "Ngưỡng cảnh báo cụ thể đang chờ bác sĩ lâm sàng chốt". These three rules (anaphylaxis
// history, an asthma-like or mast cell condition, a lesion spreading fast) are the agent's reading of the design's example
// grounds, not a clinical rule. A clinician must set the real thresholds.
const RISKY_CONDITIONS: Partial<Record<ConditionId, string>> = {
  asthma: 'hen phế quản',
  copd: 'COPD',
  mast: 'rối loạn tế bào mast',
};

function lowerFirst(text: string): string {
  return text.charAt(0).toLowerCase() + text.slice(1);
}

/** Reads the answers of the declaration and says whether to send the patient to a clinic now, and why. */
export function assessRisk(draft: IntakeDraft): RiskAssessment {
  const reasons: string[] = [];

  if (draft.allergyHistory === 'anaphylaxis') {
    const agent = draft.allergyAgent.trim();
    reasons.push(agent ? `Tiền sử phản vệ với ${lowerFirst(agent)}` : 'Tiền sử phản vệ');
  }
  for (const id of draft.conditions) {
    const name = RISKY_CONDITIONS[id];
    if (name) {
      reasons.push(`Bệnh nền ${name}`);
    }
  }
  if (draft.comparison === 'worse') {
    reasons.push('Tổn thương lan rộng nhanh trong 24 giờ');
  }

  return { high: reasons.length > 0, reasons };
}
