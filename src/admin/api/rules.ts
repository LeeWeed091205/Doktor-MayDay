import { logAdminEvent } from '@/admin/api/audit';
import { adminRequest } from '@/admin/api/scenario';
import { ApiError } from '@/shared/api/client';

// ASSUMPTION: the backend has not published a contract yet (B2), so the rule APIs of the admin app are mocks. The four
// standards, the three facilities, the five test cases and the endotype thresholds are the example data of AD-40 to AD-43 in
// the design; they are fictional. Every function goes through `adminRequest`, so the `fail` and `empty` scenarios of
// `/dev/admin` reach these screens too. Every write calls `logAdminEvent` INSIDE its `adminRequest` callback and only after
// all checks passed, so a refused write leaves no log entry.

// --- Rules (AD-40, AD-41) ----------------------------------------------------------------------------------------------

export type RuleId = 'tc1' | 'tc2' | 'tc3' | 'tc4';

export type RuleSummary = {
  id: RuleId;
  code: string;
  description: string;
  scopeLabel: string;
  hasDetail: boolean;
};

export type RuleFacility = {
  facilityId: string;
  name: string;
  enabled: boolean;
  statusLabel: string;
};

export type RuleDetail = {
  id: RuleId;
  code: string;
  title: string;
  /** The version in use. */
  version: string;
  /** The version of the draft, or `null` when there is none. */
  draftVersion: string | null;
  exposureField: string;
  exposureValue: string;
  symptomField: string;
  /** Symptoms of the version in use (the draft's symptoms are not shown on AD-41). */
  symptoms: string[];
  /** Symptoms of the draft, or `null` when there is none. AD-42 starts its edit sheet from these; AD-41 never shows them. */
  draftSymptoms: string[] | null;
  outcomeLabel: string;
  facilities: RuleFacility[];
};

// ASSUMPTION: the SPEC has no per-facility data for TC1 to TC3, so they are on at every facility. It has a detail screen
// (AD-41) only for TC4, so only TC4 has a detail.
const RULE_STATIC: { id: RuleId; code: string; description: string }[] = [
  { id: 'tc1', code: 'TC1', description: 'Khởi phát cấp ở da/niêm mạc + hô hấp hoặc tụt HA' },
  { id: 'tc2', code: 'TC2', description: '≥ 2 hệ cơ quan sau tiếp xúc dị nguyên nghi ngờ' },
  { id: 'tc3', code: 'TC3', description: 'Tụt HA sau tiếp xúc dị nguyên đã biết' },
  { id: 'tc4', code: 'TC4', description: 'Hô hấp nặng sau tiếp xúc dị nguyên, không cần tổn thương da' },
];

const ALL_FACILITIES_LABEL = 'Tất cả cơ sở';
const FACILITY_ON_LABEL = 'Đang bật';
// ASSUMPTION: 18/10/2026 is the fixed "today" of the design (as in `overview.ts`), not the clock of the device.
const FACILITY_OFF_TODAY_LABEL = 'Tắt từ 18/10';

type Tc4Store = {
  version: string;
  symptoms: string[];
  draft: { version: string; symptoms: string[] } | null;
  facilities: RuleFacility[];
  /** Result of the last test run of TC4; cleared when the draft changes or is published. */
  lastRun: RuleTestRun | null;
};

const tc4: Tc4Store = {
  version: 'v3',
  symptoms: ['Khó thở', 'Tiếng rít'],
  draft: null,
  facilities: [
    { facilityId: 'bvdl-tw', name: 'BV Da liễu TƯ · Hà Nội', enabled: true, statusLabel: FACILITY_ON_LABEL },
    { facilityId: 'co-so-2', name: 'Cơ sở 2 · Hà Đông', enabled: true, statusLabel: FACILITY_ON_LABEL },
    { facilityId: 'phong-kham-hp', name: 'Phòng khám vệ tinh · Hải Phòng', enabled: false, statusLabel: 'Tắt từ 12/10 · chờ đào tạo' },
  ],
  lastRun: null,
};

function tc4ScopeLabel(): string {
  const off = tc4.facilities.filter((facility) => !facility.enabled).length;
  return off === 0 ? ALL_FACILITIES_LABEL : `Tắt ở ${off} cơ sở`;
}

function requireReason(reason: string): void {
  if (reason.trim() === '') {
    throw new ApiError('Cần nhập lý do.', 400);
  }
}

function requireTc4(ruleId: RuleId): void {
  if (ruleId !== 'tc4') {
    throw new ApiError('Chưa có chi tiết quy tắc này.', 404);
  }
}

function tc4Detail(): RuleDetail {
  return {
    id: 'tc4',
    code: 'TC4',
    title: 'Hô hấp nặng',
    version: tc4.version,
    draftVersion: tc4.draft?.version ?? null,
    exposureField: 'tiep_xuc_di_nguyen',
    exposureValue: 'Có',
    symptomField: 'trieu_chung_ho_hap',
    symptoms: [...tc4.symptoms],
    draftSymptoms: tc4.draft ? [...tc4.draft.symptoms] : null,
    outcomeLabel: 'Cảnh báo CRITICAL · gọi hotline',
    facilities: tc4.facilities.map((facility) => ({ ...facility })),
  };
}

/** AD-40: the four standards. Only the `empty` scenario returns an empty list. */
export function listRules(): Promise<{ items: RuleSummary[] }> {
  return adminRequest(
    () => ({
      items: RULE_STATIC.map((rule) => ({
        ...rule,
        scopeLabel: rule.id === 'tc4' ? tc4ScopeLabel() : ALL_FACILITIES_LABEL,
        hasDetail: rule.id === 'tc4',
      })),
    }),
    () => ({ items: [] }),
  );
}

/** AD-41. Shows the version in use, never the draft. */
export function getRuleDetail(id: RuleId): Promise<RuleDetail> {
  return adminRequest(() => {
    requireTc4(id);
    return tc4Detail();
  });
}

/** Turns TC4 on or off at one facility. A reason is mandatory. */
export function setRuleFacilityEnabled(input: {
  ruleId: RuleId;
  facilityId: string;
  enabled: boolean;
  reason: string;
}): Promise<RuleDetail> {
  return adminRequest(() => {
    requireTc4(input.ruleId);
    requireReason(input.reason);
    const facility = tc4.facilities.find((item) => item.facilityId === input.facilityId);
    if (!facility) {
      throw new ApiError('Không tìm thấy cơ sở.', 404);
    }
    facility.enabled = input.enabled;
    facility.statusLabel = input.enabled ? FACILITY_ON_LABEL : FACILITY_OFF_TODAY_LABEL;
    logAdminEvent({
      action: 'Sửa',
      target: `Quy tắc TC4 · ${facility.name} · ${input.enabled ? 'bật' : 'tắt'}`,
      reason: input.reason.trim(),
    });
    return tc4Detail();
  });
}

// --- Test cases (AD-42) ------------------------------------------------------------------------------------------------

// ASSUMPTION [Inference]: the SPEC lists only the symptoms the screen mentions; no other respiratory symptom is invented.
export const RULE_SYMPTOM_OPTIONS = ['Khó thở', 'Tiếng rít', 'Nghẹn họng'] as const;

export type RuleOutcome = 'CRITICAL' | 'Không';

export type RuleTestCase = {
  id: string;
  name: string;
  exposure: boolean;
  symptoms: string[];
  expected: RuleOutcome;
};

// ASSUMPTION [Inference]: the SPEC gives only the name and the expected result of each case; `exposure` and `symptoms`
// are the agent's reading of the name (e.g. "Tiếng rít, không tiếp xúc" is no exposure with a stridor).
export const RULE_TEST_CASES: readonly RuleTestCase[] = [
  { id: 'case-1', name: 'Khó thở sau ăn tôm', exposure: true, symptoms: ['Khó thở'], expected: 'CRITICAL' },
  { id: 'case-2', name: 'Tiếng rít, không tiếp xúc', exposure: false, symptoms: ['Tiếng rít'], expected: 'Không' },
  { id: 'case-3', name: 'Sẩn phù đơn thuần', exposure: true, symptoms: ['Sẩn phù'], expected: 'Không' },
  { id: 'case-4', name: 'Khó thở + tụt HA', exposure: true, symptoms: ['Khó thở', 'Tụt HA'], expected: 'CRITICAL' },
  { id: 'case-5', name: 'Nghẹn họng sau NSAIDs', exposure: true, symptoms: ['Nghẹn họng'], expected: 'CRITICAL' },
];

export type RuleTestResult = {
  caseId: string;
  name: string;
  expected: RuleOutcome;
  actual: RuleOutcome;
  match: boolean;
  mismatchNote: string | null;
};

export type RuleTestRun = {
  ruleVersion: string;
  results: RuleTestResult[];
  matched: number;
  total: number;
};

/** Pure. CRITICAL when exposure is true AND at least one symptom of the case is in the rule's list. */
export function evaluateRuleCase(rule: { symptoms: readonly string[] }, testCase: RuleTestCase): RuleOutcome {
  const hit = testCase.symptoms.some((symptom) => rule.symptoms.includes(symptom));
  return testCase.exposure && hit ? 'CRITICAL' : 'Không';
}

function mismatchNoteFor(rule: { symptoms: readonly string[] }, testCase: RuleTestCase, order: number, actual: RuleOutcome): string {
  const missing = testCase.symptoms.find((symptom) => !rule.symptoms.includes(symptom));
  if (testCase.expected === 'CRITICAL' && actual === 'Không' && testCase.exposure && missing !== undefined) {
    return `Ca ${order} không khớp: “${missing}” chưa nằm trong danh sách triệu chứng hô hấp của quy tắc.`;
  }
  // Needs designer sign-off: the SPEC words only the first form of the note.
  return `Ca ${order} không khớp: mong đợi ${testCase.expected}, kết quả ${actual}.`;
}

/** Runs every sample case on the working version (the draft when there is one) and remembers the run. */
export function runRuleTests(ruleId: RuleId): Promise<RuleTestRun> {
  return adminRequest(() => {
    requireTc4(ruleId);
    const working = tc4.draft ?? { version: tc4.version, symptoms: tc4.symptoms };
    const results: RuleTestResult[] = RULE_TEST_CASES.map((testCase, index) => {
      const actual = evaluateRuleCase(working, testCase);
      const match = actual === testCase.expected;
      return {
        caseId: testCase.id,
        name: testCase.name,
        expected: testCase.expected,
        actual,
        match,
        mismatchNote: match ? null : mismatchNoteFor(working, testCase, index + 1, actual),
      };
    });
    const run: RuleTestRun = {
      ruleVersion: working.version,
      results,
      matched: results.filter((result) => result.match).length,
      total: results.length,
    };
    tc4.lastRun = run;
    return run;
  });
}

/**
 * Pure. The only condition for the publish button and for `publishRule`: a draft exists, the last run belongs to that draft,
 * every sample case ran and all of them match.
 */
export function canPublishRule(run: RuleTestRun | null, detail: RuleDetail): boolean {
  return (
    detail.draftVersion !== null &&
    run !== null &&
    run.ruleVersion === detail.draftVersion &&
    run.total === RULE_TEST_CASES.length &&
    run.matched === run.total
  );
}

/** "v3" -> "v4". */
function nextRuleVersion(version: string): string {
  const number = Number(version.replace(/^v/, ''));
  return `v${Number.isFinite(number) ? number + 1 : 1}`;
}

/** Creates or replaces the draft of TC4 with a new symptom list. A reason is mandatory. */
export function updateRuleSymptoms(input: { ruleId: RuleId; symptoms: string[]; reason: string }): Promise<RuleDetail> {
  return adminRequest(() => {
    requireTc4(input.ruleId);
    requireReason(input.reason);
    if (input.symptoms.length === 0) {
      throw new ApiError('Cần ít nhất một triệu chứng.', 422);
    }
    const version = tc4.draft?.version ?? nextRuleVersion(tc4.version);
    tc4.draft = { version, symptoms: [...input.symptoms] };
    // The old run no longer belongs to this draft.
    tc4.lastRun = null;
    logAdminEvent({ action: 'Sửa', target: `Quy tắc TC4 ${version} (nháp)`, reason: input.reason.trim() });
    return tc4Detail();
  });
}

/** Makes the draft the version in use. Refused (409) unless `canPublishRule` holds, and then nothing is logged. */
export function publishRule(input: { ruleId: RuleId; reason: string }): Promise<{ version: string }> {
  return adminRequest(() => {
    requireTc4(input.ruleId);
    requireReason(input.reason);
    if (tc4.draft === null) {
      throw new ApiError('Không có bản nháp để xuất bản.', 409);
    }
    if (!canPublishRule(tc4.lastRun, tc4Detail())) {
      throw new ApiError('Phải chạy đủ ca mẫu và khớp 100% mới được xuất bản quy tắc.', 409);
    }
    tc4.version = tc4.draft.version;
    tc4.symptoms = [...tc4.draft.symptoms];
    tc4.draft = null;
    tc4.lastRun = null;
    logAdminEvent({ action: 'Xuất bản', target: `Quy tắc TC4 ${tc4.version}`, reason: input.reason.trim() });
    return { version: tc4.version };
  });
}

// --- Endotype thresholds (AD-43) ---------------------------------------------------------------------------------------

export type EndotypeThresholds = {
  /** CSU Type I: total IgE above this, IU/mL. */
  igeType1Min: number;
  /** CSU Type IIb: total IgE below this, IU/mL. */
  igeType2bMax: number;
  /** CSU Type IIb: basophils below this, G/L. */
  basophilMax: number;
};

export type EndotypeModel = {
  version: string;
  status: 'active' | 'draft' | 'rolled-back';
  thresholds: EndotypeThresholds;
};

export type EndotypeState = {
  active: EndotypeModel;
  draft: EndotypeModel | null;
  nextVersion: string;
  history: EndotypeModel[];
};

// ASSUMPTION [Inference]: the SPEC of AD-43 has only "Lưu thành v1.5 (nháp)" and the line "Đổi ngưỡng tạo mô hình version mới,
// có rollback"; it draws no screen to activate a draft. So here a rollback drops the draft and keeps v1.4 in use, and
// activating a draft has no screen yet.
const endotype: {
  active: EndotypeModel;
  draft: EndotypeModel | null;
  nextMinor: number;
  history: EndotypeModel[];
} = {
  active: { version: 'v1.4', status: 'active', thresholds: { igeType1Min: 40, igeType2bMax: 40, basophilMax: 0.01 } },
  draft: null,
  nextMinor: 5,
  history: [],
};

function endotypeSnapshot(): EndotypeState {
  return {
    active: { ...endotype.active, thresholds: { ...endotype.active.thresholds } },
    draft: endotype.draft ? { ...endotype.draft, thresholds: { ...endotype.draft.thresholds } } : null,
    nextVersion: `v1.${endotype.nextMinor}`,
    history: endotype.history.map((model) => ({ ...model, thresholds: { ...model.thresholds } })),
  };
}

export function getEndotypeState(): Promise<EndotypeState> {
  return adminRequest(endotypeSnapshot);
}

/** Pure. Every threshold must be a finite number above 0. */
export function validateEndotypeThresholds(t: EndotypeThresholds): string | null {
  const values = [t.igeType1Min, t.igeType2bMax, t.basophilMax];
  // Needs designer sign-off: the SPEC has no wording for an invalid threshold.
  return values.every((value) => Number.isFinite(value) && value > 0) ? null : 'Giá trị ngưỡng không hợp lệ.';
}

function sameThresholds(a: EndotypeThresholds, b: EndotypeThresholds): boolean {
  return a.igeType1Min === b.igeType1Min && a.igeType2bMax === b.igeType2bMax && a.basophilMax === b.basophilMax;
}

/** Saves the thresholds as the next version in `draft`; the version in use does not change. A reason is mandatory. */
export function saveEndotypeDraft(input: { thresholds: EndotypeThresholds; reason: string }): Promise<EndotypeModel> {
  return adminRequest(() => {
    requireReason(input.reason);
    const invalid = validateEndotypeThresholds(input.thresholds);
    if (invalid) {
      throw new ApiError(invalid, 422);
    }
    if (sameThresholds(input.thresholds, endotype.active.thresholds)) {
      // Needs designer sign-off: wording of the agent.
      throw new ApiError('Chưa có thay đổi so với bản đang dùng.', 409);
    }
    const version = endotype.draft?.version ?? `v1.${endotype.nextMinor}`;
    endotype.draft = { version, status: 'draft', thresholds: { ...input.thresholds } };
    logAdminEvent({ action: 'Tạo', target: `Mô hình endotype ${version} (nháp)`, reason: input.reason.trim() });
    return { ...endotype.draft, thresholds: { ...endotype.draft.thresholds } };
  });
}

/** Drops the draft: it moves to `history` as `rolled-back`, its version number is not used again, v1.4 stays in use. */
export function rollbackEndotypeDraft(input: { reason: string }): Promise<EndotypeState> {
  return adminRequest(() => {
    requireReason(input.reason);
    if (endotype.draft === null) {
      throw new ApiError('Không có bản nháp để hoàn tác.', 409);
    }
    const dropped: EndotypeModel = { ...endotype.draft, status: 'rolled-back' };
    endotype.history.unshift(dropped);
    endotype.draft = null;
    endotype.nextMinor += 1;
    logAdminEvent({
      action: 'Sửa',
      target: `Mô hình endotype ${dropped.version} hoàn tác về ${endotype.active.version}`,
      reason: input.reason.trim(),
    });
    return endotypeSnapshot();
  });
}
