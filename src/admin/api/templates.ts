import { logAdminEvent } from '@/admin/api/audit';
import { adminRequest } from '@/admin/api/scenario';
import { ApiError } from '@/shared/api/client';

// ASSUMPTION: the backend has not published a contract yet (B2), so the template APIs of the admin app are mocks. The
// templates, versions, counts and the question are the example data of AD-30, AD-31 and AD-32 in the design; they are
// fictional. Every function goes through `adminRequest`, so the `fail` and `empty` scenarios of `/dev/admin` reach these
// screens too. There is no function that deletes a template: a template that has records is never hard-deleted, it is only
// retired or its version is locked (SPEC AD-30).

export type TemplateKind = 'chronic' | 'acute' | 'patient';

export type TemplateStatus = 'active' | 'draft' | 'staging' | 'retired' | 'replaced';

export const TEMPLATE_STATUS_LABEL: Record<TemplateStatus, string> = {
  active: 'Đang dùng',
  draft: 'Bản nháp',
  staging: 'Staging',
  retired: 'Ngừng dùng',
  replaced: 'Đã thay thế',
};

export type TemplateFilter = 'all' | TemplateKind;

type StoredVersion = {
  version: string;
  status: TemplateStatus;
  /** The grey line of the list row (AD-30). */
  listMeta: string;
  /** The line of the version history (AD-31). */
  historyNote: string;
  /** Records that use this version. */
  recordCount: number;
};

type StoredTemplate = {
  templateId: string;
  name: string;
  kind: TemplateKind;
  versions: StoredVersion[];
};

// ASSUMPTION [Inference]: the SPEC gives the history lines (AD-31) of the chronic template only. For the other two the
// history line is the list line. Shared with admin-manage-05, which writes to this store (publish, compare, draft).
const templateStore: StoredTemplate[] = [
  {
    templateId: 'chronic-record',
    name: 'Bệnh án mày đay mạn',
    kind: 'chronic',
    versions: [
      { version: 'v2.2', status: 'draft', listMeta: 'Sửa 09:20 bởi tran.thu.ha', historyNote: 'Bản nháp · 6 thay đổi', recordCount: 0 },
      { version: 'v2.1', status: 'active', listMeta: '183 biến · 412 hồ sơ · xuất bản 01/09', historyNote: 'Đang dùng · 01/09/2026', recordCount: 412 },
      { version: 'v2.0', status: 'replaced', listMeta: 'Đã thay thế · 12/06/2026', historyNote: 'Đã thay thế · 12/06/2026', recordCount: 0 },
    ],
  },
  {
    templateId: 'acute-record',
    name: 'Bệnh án mày đay cấp',
    kind: 'acute',
    versions: [
      { version: 'v1.1', status: 'active', listMeta: '9 phần · 128 hồ sơ', historyNote: '9 phần · 128 hồ sơ', recordCount: 128 },
      { version: 'v1.0', status: 'retired', listMeta: '41 hồ sơ cũ · khoá', historyNote: '41 hồ sơ cũ · khoá', recordCount: 41 },
    ],
  },
  {
    templateId: 'patient-questionnaire-chronic',
    name: 'Bộ câu hỏi Bệnh nhân (mạn)',
    kind: 'patient',
    versions: [{ version: 'v1.3', status: 'staging', listMeta: '56 câu · chờ duyệt', historyNote: '56 câu · chờ duyệt', recordCount: 0 }],
  },
];

// The order of the five rows of AD-30. It is the design's order, not a sort by status.
const LIST_ORDER: { templateId: string; version: string }[] = [
  { templateId: 'chronic-record', version: 'v2.1' },
  { templateId: 'chronic-record', version: 'v2.2' },
  { templateId: 'acute-record', version: 'v1.1' },
  { templateId: 'patient-questionnaire-chronic', version: 'v1.3' },
  { templateId: 'acute-record', version: 'v1.0' },
];

// --- List (AD-30) -----------------------------------------------------------------------------------------------------

export type TemplateListItem = {
  /** `${templateId}@${version}`. */
  key: string;
  templateId: string;
  name: string;
  /** "v2.1". */
  version: string;
  status: Exclude<TemplateStatus, 'replaced'>;
  kind: TemplateKind;
  meta: string;
};

/**
 * AD-30. Every version that is not "replaced" is one row. ASSUMPTION [Inference]: the chip "Mạn" is `chronic`, "Cấp" is
 * `acute` and "Bệnh nhân" is `patient`. The `empty` scenario returns no rows.
 */
export function listTemplates(filter: TemplateFilter): Promise<{ items: TemplateListItem[] }> {
  return adminRequest(
    () => {
      const items: TemplateListItem[] = [];
      for (const slot of LIST_ORDER) {
        const template = templateStore.find((item) => item.templateId === slot.templateId);
        const version = template?.versions.find((item) => item.version === slot.version);
        if (!template || !version || version.status === 'replaced') {
          continue;
        }
        if (filter !== 'all' && template.kind !== filter) {
          continue;
        }
        items.push({
          key: `${template.templateId}@${version.version}`,
          templateId: template.templateId,
          name: template.name,
          version: version.version,
          status: version.status,
          kind: template.kind,
          meta: version.listMeta,
        });
      }
      return { items };
    },
    () => ({ items: [] }),
  );
}

// --- Detail and version history (AD-31) ---------------------------------------------------------------------------------

export type TemplateVersionItem = {
  version: string;
  status: TemplateStatus;
  note: string;
  isDraft: boolean;
};

export type TemplateDetail = {
  templateId: string;
  name: string;
  kind: TemplateKind;
  /** "183 biến". */
  sizeLabel: string;
  /** The version in use; `null` when none is (the questionnaire is only in staging). */
  current: { version: string; statusLabel: string; usageLabel: string; publishedLabel: string } | null;
  structure: { code: string; name: string; variables: number }[];
  versions: TemplateVersionItem[];
  /** "v2.2", or `null` when the template has no draft. */
  draftVersion: string | null;
  /** Where "Xem như bệnh nhân / bác sĩ" goes; `null` when there is nothing to preview. */
  preview: { templateId: string; version: string } | null;
};

type DetailExtra = Pick<TemplateDetail, 'sizeLabel' | 'structure' | 'preview'> & { publishedLabel: string };

// ASSUMPTION [Inference]: the design puts "Xem như bệnh nhân / bác sĩ" on AD-31 and the preview of AD-32 is the patient
// questionnaire v1.3, so the chronic record template opens that questionnaire (it goes with it). The acute template has none.
// `publishedLabel` of the acute template is empty because the SPEC has no date or publisher for it; the screen hides it.
const DETAIL_EXTRA: Record<string, DetailExtra> = {
  'chronic-record': {
    sizeLabel: '183 biến',
    publishedLabel: 'Xuất bản 01/09/2026 bởi tran.thu.ha',
    structure: [
      { code: 'A', name: 'Hành chính', variables: 12 },
      { code: 'B', name: 'Bệnh án', variables: 94 },
      { code: 'C', name: 'Cận lâm sàng', variables: 58 },
      { code: 'D', name: 'Chẩn đoán & điều trị', variables: 19 },
    ],
    preview: { templateId: 'patient-questionnaire-chronic', version: 'v1.3' },
  },
  'acute-record': { sizeLabel: '9 phần', publishedLabel: '', structure: [], preview: null },
  'patient-questionnaire-chronic': {
    sizeLabel: '56 câu',
    publishedLabel: '',
    structure: [],
    preview: { templateId: 'patient-questionnaire-chronic', version: 'v1.3' },
  },
};

function findTemplate(templateId: string): StoredTemplate {
  const template = templateStore.find((item) => item.templateId === templateId);
  if (!template) {
    throw new ApiError('Không tìm thấy template.', 404);
  }
  return template;
}

/** AD-31. An unknown id fails with 404. `usageLabel` is read from the store, so a later publish can change it. */
export function getTemplateDetail(templateId: string): Promise<TemplateDetail> {
  return adminRequest(() => {
    const template = findTemplate(templateId);
    const extra = DETAIL_EXTRA[templateId];
    const active = template.versions.find((item) => item.status === 'active');
    const draft = template.versions.find((item) => item.status === 'draft');

    return {
      templateId: template.templateId,
      name: template.name,
      kind: template.kind,
      sizeLabel: extra.sizeLabel,
      current: active
        ? {
            version: active.version,
            statusLabel: TEMPLATE_STATUS_LABEL.active,
            usageLabel: `${active.recordCount} hồ sơ dùng version này`,
            publishedLabel: extra.publishedLabel,
          }
        : null,
      structure: extra.structure.map((part) => ({ ...part })),
      versions: template.versions.map((item) => ({
        version: item.version,
        status: item.status,
        note: item.historyNote,
        isDraft: item.status === 'draft',
      })),
      draftVersion: draft?.version ?? null,
      preview: extra.preview ? { ...extra.preview } : null,
    };
  });
}

// --- Question preview (AD-32) ---------------------------------------------------------------------------------------------

export type PreviewQuestion = {
  number: number;
  /** "B.2 THỜI GIAN & BIỂU HIỆN". */
  section: string | null;
  text: string | null;
  options: { label: string; reveals: string | null }[];
  /** A question without options: what the answer box says ("Chọn ngày", the placeholder). Backend templates only. */
  hint?: string;
  /** The grey help line under the question. Backend templates only. */
  help?: string;
};

export type QuestionPreviewData = {
  title: string;
  /** "v1.3". */
  version: string;
  total: number;
  questions: PreviewQuestion[];
};

const QUESTION_TOTAL = 56;

// ASSUMPTION [Inference]: the SPEC gives the content of question 9 only, so the other 55 questions have no section, text or
// options; the screen says so instead of inventing medical questions.
function buildQuestions(): PreviewQuestion[] {
  const questions: PreviewQuestion[] = [];
  for (let number = 1; number <= QUESTION_TOTAL; number += 1) {
    if (number === 9) {
      questions.push({
        number,
        section: 'B.2 THỜI GIAN & BIỂU HIỆN',
        text: 'Trong suốt thời gian bị bệnh, bạn có biểu hiện nào?',
        options: [
          { label: 'Chỉ nổi sẩn phù', reveals: null },
          { label: 'Chỉ phù mạch', reveals: null },
          { label: 'Cả sẩn phù và phù mạch', reveals: 'hiện B.3 và B.4' },
        ],
      });
    } else {
      questions.push({ number, section: null, text: null, options: [] });
    }
  }
  return questions;
}

/** AD-32. Only the patient questionnaire v1.3 has a preview; anything else fails with 404. */
export function getQuestionPreview(templateId: string, version: string): Promise<QuestionPreviewData> {
  return adminRequest(() => {
    if (templateId !== 'patient-questionnaire-chronic' || version !== 'v1.3') {
      throw new ApiError('Không có bản xem trước.', 404);
    }
    return { title: findTemplate(templateId).name, version, total: QUESTION_TOTAL, questions: buildQuestions() };
  });
}

// --- Shared data of the draft v2.2 (AD-33 to AD-37) ---------------------------------------------------------------------------
// ASSUMPTION: the data below is the example data of AD-33 to AD-37 in the design; it is fictional. Only the chronic record
// template has a draft. Every write sits inside the `adminRequest` callback, so the `fail` scenario changes nothing in the
// store, and a write calls `logAdminEvent` in the same callback. There is no function that deletes a template, a version or a
// catalog value (AD-36: "Không xoá cứng").

const DRAFT_TEMPLATE_ID = 'chronic-record';
const DRAFT_VERSION = 'v2.2';
const ACTIVE_VERSION = 'v2.1';
// ASSUMPTION: 18/10/2026 is the fixed "today" of the design, as in `overview.ts`, so a publish always reads the same.
const PUBLISH_DATE_LABEL = '18/10/2026';

function requireReason(reason: string): string {
  const trimmed = reason.trim();
  if (trimmed === '') {
    throw new ApiError('Cần nhập lý do.', 400);
  }
  return trimmed;
}

// --- Compare two versions (AD-35) ---------------------------------------------------------------------------------------

export type DiffKind = 'add' | 'edit' | 'remove';

export type DiffChange = {
  field: string;
  kind: DiffKind;
  breaking: boolean;
  before: string | null;
  after: string | null;
};

export type VersionDiff = {
  templateId: string;
  from: string;
  to: string;
  changes: DiffChange[];
  counts: { total: number; add: number; edit: number; remove: number; breaking: number };
};

// The first four are the rows of AD-35, in its order. ASSUMPTION [Inference]: the SPEC draws four rows but the header says
// "6 thay đổi · Thêm 3 · Sửa 2 · Xoá 1", so `uas7_tuan_truoc` and `ngay_bat_dau_dieu_tri` are added to make the numbers
// agree; their names and types are fictional. Needs designer sign-off.
const VERSION_CHANGES: DiffChange[] = [
  {
    field: 'test_lanh_ket_qua',
    kind: 'edit',
    breaking: true,
    before: 'text',
    after: 'single_choice (Âm tính / Dương tính / Không làm)',
  },
  { field: 'dieu_tri_tac_dung_phu', kind: 'add', breaking: false, before: null, after: 'multi_choice · B.9' },
  { field: 'aas7_tong', kind: 'add', breaking: false, before: null, after: 'number · 0–90' },
  { field: 'ghi_chu_khac_b4', kind: 'remove', breaking: false, before: 'long_text', after: null },
  { field: 'uas7_tuan_truoc', kind: 'edit', breaking: false, before: 'number · 0–42', after: 'number · 0–42 · bắt buộc' },
  { field: 'ngay_bat_dau_dieu_tri', kind: 'add', breaking: false, before: null, after: 'date · B.9' },
];

function countChanges(changes: DiffChange[]): VersionDiff['counts'] {
  return {
    total: changes.length,
    add: changes.filter((item) => item.kind === 'add').length,
    edit: changes.filter((item) => item.kind === 'edit').length,
    remove: changes.filter((item) => item.kind === 'remove').length,
    breaking: changes.filter((item) => item.breaking).length,
  };
}

/** AD-35. Only `chronic-record` v2.1 to v2.2 has data; any other pair fails with 404. */
export function getVersionDiff(templateId: string, from: string, to: string): Promise<VersionDiff> {
  return adminRequest(() => {
    if (templateId !== DRAFT_TEMPLATE_ID || from !== ACTIVE_VERSION || to !== DRAFT_VERSION) {
      throw new ApiError('Không có dữ liệu so sánh.', 404);
    }
    const changes = VERSION_CHANGES.map((item) => ({ ...item }));
    return { templateId, from, to, changes, counts: countChanges(changes) };
  });
}

// --- Publish flow (AD-33, AD-34) ------------------------------------------------------------------------------------------

export type PublishStage = 'draft' | 'staging' | 'production';

export type BreakingInfo = {
  count: number;
  fields: string[];
  affectedRecordsLabel: string;
  rollbackLabel: string;
};

export type PublishFlow = {
  templateId: string;
  templateName: string;
  version: string;
  stage: PublishStage;
  changeCount: number;
  draftNote: string;
  stagingNote: string;
  productionNote: string;
  test: { passed: number; total: number; failureLine: string | null };
  breaking: BreakingInfo | null;
};

// Where the draft is in the flow. "Staging" is running at the start (step 1 done, step 2 running), as AD-33 draws it.
let flowStage: PublishStage = 'staging';

function requireDraftTemplate(templateId: string): StoredTemplate {
  if (templateId !== DRAFT_TEMPLATE_ID) {
    throw new ApiError('Template này không có bản nháp để xuất bản.', 404);
  }
  return findTemplate(templateId);
}

/** AD-33. Only `chronic-record` has a draft; any other id fails with 404. */
export function getPublishFlow(templateId: string): Promise<PublishFlow> {
  return adminRequest(() => {
    const template = requireDraftTemplate(templateId);
    return {
      templateId,
      templateName: template.name,
      version: DRAFT_VERSION,
      stage: flowStage,
      changeCount: VERSION_CHANGES.length,
      draftNote: '6 thay đổi · sửa 09:20',
      stagingNote: 'Kiểm thử trên 20 hồ sơ mẫu',
      productionNote: 'Áp dụng cho hồ sơ mới',
      test: { passed: 19, total: 20, failureLine: 'HS mẫu #14: trường test_lanh_ket_qua đổi kiểu' },
      breaking: {
        count: 1,
        fields: ['test_lanh_ket_qua'],
        affectedRecordsLabel: '412 hồ sơ dùng v2.1',
        rollbackLabel: 'Về v2.1 trong 24 giờ',
      },
    };
  });
}

/**
 * AD-33 "Chuyển lên Production" after the confirmations. A reason is always required; a flow with breaking changes also needs
 * the version typed again (AD-34). v2.2 becomes "active" and v2.1 "replaced" in the shared store, so AD-30 and AD-31 follow.
 * Records and versions are never removed: the old records keep the version they were made with.
 */
export function promoteToProduction(templateId: string, input: { reason: string; typedVersion?: string }): Promise<void> {
  return adminRequest(() => {
    const template = requireDraftTemplate(templateId);
    if (flowStage === 'production') {
      throw new ApiError('Bản nháp này đã được xuất bản.', 409);
    }
    if (flowStage === 'draft') {
      throw new ApiError('Bản nháp chưa qua staging.', 409);
    }
    const reason = requireReason(input.reason);
    // The mock flow always carries one breaking change (`getPublishFlow`), so the typed version is always checked.
    if (input.typedVersion?.trim().toLowerCase() !== DRAFT_VERSION.toLowerCase()) {
      throw new ApiError('Gõ lại đúng số version để xác nhận.', 400);
    }

    const draft = template.versions.find((item) => item.version === DRAFT_VERSION);
    const active = template.versions.find((item) => item.version === ACTIVE_VERSION);
    if (!draft || !active) {
      throw new ApiError('Không tìm thấy version.', 404);
    }

    flowStage = 'production';
    draft.status = 'active';
    draft.listMeta = '183 biến · 0 hồ sơ · xuất bản 18/10';
    draft.historyNote = `Đang dùng · ${PUBLISH_DATE_LABEL}`;
    draft.recordCount = 0;
    active.status = 'replaced';
    active.listMeta = `Đã thay thế · ${PUBLISH_DATE_LABEL}`;
    active.historyNote = `Đã thay thế · ${PUBLISH_DATE_LABEL}`;
    DETAIL_EXTRA[templateId].publishedLabel = `Xuất bản ${PUBLISH_DATE_LABEL} bởi tran.thu.ha`;

    logAdminEvent({ action: 'Xuất bản', target: `${template.name} ${DRAFT_VERSION}`, reason });
  });
}

/**
 * AD-33 "Quay về bản nháp". ASSUMPTION [Inference]: the reason is required here too (the SPEC asks for it at AD-34 only); every
 * action that changes the publish state asks for one.
 */
export function revertToDraft(templateId: string, reason: string): Promise<void> {
  return adminRequest(() => {
    const template = requireDraftTemplate(templateId);
    if (flowStage === 'production') {
      throw new ApiError('Bản nháp này đã được xuất bản.', 409);
    }
    const trimmed = requireReason(reason);
    flowStage = 'draft';
    logAdminEvent({ action: 'Sửa', target: `Quay về bản nháp ${template.name} ${DRAFT_VERSION}`, reason: trimmed });
  });
}

// --- Draft and optimistic lock (AD-37) ----------------------------------------------------------------------------------

export type DraftField = { name: string; summary: string; change: DiffKind };

export type DraftSession = {
  templateId: string;
  version: string;
  openedRevision: number;
  openedAtLabel: string;
  fields: DraftField[];
};

export type DraftConflict = {
  /** The revision on the server that these fields were read from; `resolveDraftConflict` sends it back as `seenRevision`. */
  serverRevision: number;
  savedBy: string;
  savedAt: string;
  openedAt: string;
  fields: { name: string; mine: string; theirs: string }[];
};

/** 409: the draft changed on the server after it was read; nothing was written. */
export class DraftConflictError extends ApiError {
  readonly conflict: DraftConflict;

  constructor(conflict: DraftConflict) {
    super('Người khác vừa lưu bản nháp này.', 409);
    this.name = 'DraftConflictError';
    this.conflict = conflict;
  }
}

// ASSUMPTION: a version number is the optimistic lock (SPEC AD-37: "Khoá lạc quan theo version"). The mock starts with the
// server one ahead of this admin's copy, so the conflict of the design is there the first time the draft opens.
const INITIAL_SERVER_REVISION = 7;
const INITIAL_CLIENT_REVISION = 6;
let serverRevision = INITIAL_SERVER_REVISION;
let clientRevision = INITIAL_CLIENT_REVISION;

function currentConflict(): DraftConflict {
  return {
    serverRevision,
    savedBy: 'le.thi.hoa',
    savedAt: '09:38',
    openedAt: '09:20',
    fields: [{ name: 'aas7_tong', mine: 'number · 0–90 · bắt buộc', theirs: 'number · 0–90 · không bắt buộc' }],
  };
}

/** AD-37. `conflict` is set while this admin's copy is behind the server. Only `chronic-record` has a draft. */
export function openDraft(templateId: string): Promise<{ session: DraftSession; conflict: DraftConflict | null }> {
  return adminRequest(() => {
    if (templateId !== DRAFT_TEMPLATE_ID) {
      throw new ApiError('Template này không có bản nháp.', 404);
    }
    const fields: DraftField[] = VERSION_CHANGES.map((item) => ({
      name: item.field,
      // `aas7_tong` is the admin's own version in AD-37 ("bắt buộc").
      summary: item.field === 'aas7_tong' ? 'number · 0–90 · bắt buộc' : (item.after ?? item.before ?? '—'),
      change: item.kind,
    }));
    return {
      session: { templateId, version: DRAFT_VERSION, openedRevision: clientRevision, openedAtLabel: '09:20', fields },
      conflict: clientRevision !== serverRevision ? currentConflict() : null,
    };
  });
}

/**
 * AD-37 "Áp dụng và tiếp tục sửa". `seenRevision` is the server revision the choices were made against
 * (`conflict.serverRevision`). If the server moved on since, nothing is written and a `DraftConflictError` carries the new
 * conflict: no silent overwrite.
 */
export function resolveDraftConflict(
  templateId: string,
  input: { seenRevision: number; choices: Record<string, 'mine' | 'theirs'> },
): Promise<{ revision: number }> {
  return adminRequest(() => {
    const template = requireDraftTemplate(templateId);
    if (input.seenRevision !== serverRevision) {
      throw new DraftConflictError(currentConflict());
    }
    const conflict = currentConflict();
    if (conflict.fields.some((field) => input.choices[field.name] === undefined)) {
      throw new ApiError('Chọn bản giữ cho mọi trường bị trùng.', 400);
    }
    clientRevision = serverRevision;
    logAdminEvent({
      action: 'Sửa',
      target: `Bản nháp ${DRAFT_VERSION} ${template.name} (${conflict.fields.length} trường trùng)`,
    });
    return { revision: serverRevision };
  });
}

/** For `/dev/admin`: puts the draft back in the state of AD-37 (the server one revision ahead). */
export function resetDraftConflictMock(): void {
  serverRevision = INITIAL_SERVER_REVISION;
  clientRevision = INITIAL_CLIENT_REVISION;
}

// --- Closed catalog (AD-36) ----------------------------------------------------------------------------------------------

export type CatalogValue = { code: string; label: string; hidden: boolean };

export type Catalog = { key: string; values: CatalogValue[] };

/** 409: the typed value means the same as one that exists. `message` is the sentence the screen shows. */
export class CatalogDuplicateError extends ApiError {
  readonly typed: string;
  readonly existing: string;

  constructor(typed: string, existing: string) {
    super(`“${typed}” trùng nghĩa với “${existing}” — chưa thêm.`, 409);
    this.name = 'CatalogDuplicateError';
    this.typed = typed;
    this.existing = existing;
  }
}

const catalogStore: Record<string, CatalogValue[]> = {
  tinh_trang_benh: [
    { code: 'khoi_benh', label: 'Khỏi bệnh', hidden: false },
    { code: 'do_nhieu', label: 'Đỡ nhiều', hidden: false },
    { code: 'do_mot_phan', label: 'Đỡ một phần', hidden: false },
    { code: 'khong_do', label: 'Không đỡ', hidden: false },
    { code: 'nang_hon', label: 'Nặng hơn', hidden: false },
    { code: 'khong_ro', label: 'Không rõ', hidden: true },
  ],
};

const ACCENTED = 'àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ';
const PLAIN = 'a'.repeat(17) + 'e'.repeat(11) + 'i'.repeat(5) + 'o'.repeat(17) + 'u'.repeat(11) + 'y'.repeat(5) + 'd';
const DIGIT_WORD: Record<string, string> = {
  '0': 'khong',
  '1': 'mot',
  '2': 'hai',
  '3': 'ba',
  '4': 'bon',
  '5': 'nam',
  '6': 'sau',
  '7': 'bay',
  '8': 'tam',
  '9': 'chin',
};

/**
 * Lower case, no accents, a lone digit written as a word ("1" is "mot"), one space between words. A table is used instead of
 * `String.prototype.normalize` ([Unverified] on Hermes); combining marks left by a keyboard that types decomposed letters are
 * dropped with a range.
 */
function foldVietnamese(text: string): string {
  let folded = '';
  for (const char of text.toLowerCase().replace(/[̀-ͯ]/g, '')) {
    const index = ACCENTED.indexOf(char);
    folded += index === -1 ? char : PLAIN[index];
  }
  return folded
    .split(/\s+/)
    .filter((word) => word !== '')
    .map((word) => DIGIT_WORD[word] ?? word)
    .join(' ');
}

function findCatalog(key: string): CatalogValue[] {
  const values = catalogStore[key];
  if (!values) {
    throw new ApiError('Không tìm thấy danh mục.', 404);
  }
  return values;
}

/** AD-36. Only `tinh_trang_benh` exists; any other key fails with 404. */
export function getCatalog(key: string): Promise<Catalog> {
  return adminRequest(() => ({ key, values: findCatalog(key).map((item) => ({ ...item })) }));
}

/**
 * AD-36 "Thêm giá trị". A label that means the same as an existing one (hidden ones too) is refused with a
 * `CatalogDuplicateError`; a new value goes to the end of the list.
 */
export function addCatalogValue(key: string, label: string): Promise<CatalogValue> {
  return adminRequest(() => {
    const values = findCatalog(key);
    const typed = label.trim();
    if (typed === '') {
      throw new ApiError('Nhập giá trị.', 400);
    }
    const folded = foldVietnamese(typed);
    const same = values.find((item) => foldVietnamese(item.label) === folded);
    if (same) {
      throw new CatalogDuplicateError(typed, same.label);
    }
    const value: CatalogValue = {
      code: folded.replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, ''),
      label: typed,
      hidden: false,
    };
    values.push(value);
    logAdminEvent({ action: 'Tạo', target: `Danh mục ${key}: ${typed}` });
    return { ...value };
  });
}

/** AD-36: hide a value from new choices, or show it again. A reason is required. There is no delete. */
export function setCatalogValueHidden(key: string, code: string, hidden: boolean, reason: string): Promise<void> {
  return adminRequest(() => {
    const values = findCatalog(key);
    const trimmed = requireReason(reason);
    const value = values.find((item) => item.code === code);
    if (!value) {
      throw new ApiError('Không tìm thấy giá trị.', 404);
    }
    value.hidden = hidden;
    logAdminEvent({ action: 'Sửa', target: `Danh mục ${key}: ${hidden ? 'ẩn' : 'hiện'} ${value.label}`, reason: trimmed });
  });
}
