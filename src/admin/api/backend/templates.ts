import type { PreviewQuestion } from '@/admin/api/templates';
import { AdminFieldError } from '@/admin/api/backend/errors';
import type { EntityFormField, EntityFormValues } from '@/admin/components/entity-form-sheet';
import { ApiError } from '@/shared/api/client';
import type {
  OptionResponse,
  QuestionResponse,
  SectionTreeResponse,
  TemplateResponse,
  TemplateTreeResponse,
} from '@/shared/api/generated/schema';
import * as formTemplateService from '@/shared/api/services/form-template';

// Form templates of the backend (`/templates/**`, ADMIN only), for the template screens of the admin app (tasks 6.9, 6.10).
// The backend's model is simpler than the mock's: one template has a code (`code_template`, its id), a name, a free version
// string and `is_active`; no drafts, staging or version history. The sections and questions are edited by task 6.11, in
// `template-editor.ts`.

export type LiveTemplateKind = 'chronic' | 'acute' | 'other';

export type LiveTemplate = {
  /** `code_template`, e.g. "MAN-KHAM-DAU-V1". */
  id: string;
  name: string;
  /** '' when there is none. */
  description: string;
  /** As stored, e.g. "1.0". */
  version: string;
  /** "v1.0". */
  versionLabel: string;
  active: boolean;
  /** Guessed from the code: the backend has no kind. */
  kind: LiveTemplateKind;
  /** "19/12/2026", '' when the backend sent no date. */
  updatedLabel: string;
};

export type FilledBy = 'patient' | 'doctor' | 'both';

export type LiveOption = {
  /** The backend's id of the choice; '' for one not saved yet. */
  id: string;
  text: string;
  /** `option_value`, which answers are stored under: it must not change once the question has answers. */
  value: string;
  hasTextInput: boolean;
  triggerImageUpload: boolean;
  imageUploadLabel: string;
};

export type LiveQuestion = {
  id: string;
  text: string;
  order: number;
  /** `type_question` as sent: text, number, date, radio, checkbox, image_upload, label, group_questions, mix_text_image. */
  type: string;
  typeLabel: string;
  required: boolean;
  placeholder: string;
  helpText: string;
  options: LiveOption[];
};

export type LiveSection = {
  id: string;
  title: string;
  order: number;
  required: boolean;
  filledBy: FilledBy;
  filledByLabel: string;
  questions: LiveQuestion[];
};

export type LiveTemplateDetail = LiveTemplate & {
  sections: LiveSection[];
  /** Questions that ask something: labels and groups are not counted. */
  questionCount: number;
};

export type LiveTemplateFilter = 'all' | 'active' | 'inactive';

export const TEMPLATE_ACTIVE_LABEL = 'Đang dùng';
export const TEMPLATE_INACTIVE_LABEL = 'Ngừng dùng';

const KIND_LABEL: Record<LiveTemplateKind, string> = { chronic: 'Mạn', acute: 'Cấp', other: 'Khác' };

export const FILLED_BY_LABEL: Record<FilledBy, string> = {
  patient: 'Bệnh nhân điền',
  doctor: 'Bác sĩ điền',
  both: 'Bệnh nhân và bác sĩ',
};

export const QUESTION_TYPE_LABEL: Record<string, string> = {
  text: 'Chữ',
  number: 'Số',
  date: 'Ngày',
  radio: 'Chọn một',
  checkbox: 'Chọn nhiều',
  image_upload: 'Ảnh',
  label: 'Ghi chú',
  group_questions: 'Nhóm câu hỏi',
  mix_text_image: 'Chữ và ảnh',
};

/** Types that hold no answer: shown in the preview, not counted as questions. */
const NO_ANSWER_TYPES = new Set(['label', 'group_questions']);

/** The backend's rules for a template code (`FormTemplateServiceImpl.validateId`). */
const CODE_PATTERN = /^[A-Za-z0-9_-]+$/;
const CODE_MAX = 100;
const NAME_MAX = 255;
const VERSION_MAX = 50;
/** The backend's largest page (`MAX_PAGE_SIZE`). */
const PAGE_LIMIT = 100;

export function kindLabel(kind: LiveTemplateKind): string {
  return KIND_LABEL[kind];
}

function kindOf(code: string): LiveTemplateKind {
  if (/^MAN[-_]/i.test(code)) {
    return 'chronic';
  }
  if (/^CAP[-_]/i.test(code)) {
    return 'acute';
  }
  return 'other';
}

/** A timestamp in UTC shown as the phone's local date. */
function dateLabel(iso: string | null | undefined): string {
  if (iso == null || iso === '') {
    return '';
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
}

function toTemplate(dto: TemplateResponse): LiveTemplate {
  const id = dto.code_template ?? '';
  const version = dto.version ?? '';
  return {
    id,
    name: dto.name ?? id,
    description: dto.description ?? '',
    version,
    versionLabel: version === '' ? '' : /^v/i.test(version) ? version : `v${version}`,
    active: dto.is_active ?? true,
    kind: kindOf(id),
    updatedLabel: dateLabel(dto.updated_at ?? dto.created_at),
  };
}

function toFilledBy(value: string | null | undefined): FilledBy {
  return value === 'patient' || value === 'doctor' ? value : 'both';
}

function byOrder<T extends { order?: number }>(left: T, right: T): number {
  return (left.order ?? 0) - (right.order ?? 0);
}

function toOption(dto: OptionResponse) {
  return {
    id: dto.id == null ? '' : String(dto.id),
    text: dto.option_text ?? dto.option_value ?? '',
    value: dto.option_value ?? dto.option_text ?? '',
    hasTextInput: dto.has_text_input ?? false,
    triggerImageUpload: dto.trigger_image_upload ?? false,
    imageUploadLabel: dto.image_upload_label ?? '',
  };
}

function toQuestion(dto: QuestionResponse): LiveQuestion {
  const type = dto.type_question ?? 'text';
  return {
    id: dto.question_id ?? '',
    text: dto.question_text ?? '',
    order: dto.order ?? 0,
    type,
    typeLabel: QUESTION_TYPE_LABEL[type] ?? type,
    required: dto.is_required ?? false,
    placeholder: dto.placeholder ?? '',
    helpText: dto.help_text ?? '',
    options: [...(dto.options ?? [])].sort(byOrder).map(toOption),
  };
}

function toSection(dto: SectionTreeResponse): LiveSection {
  const filledBy = toFilledBy(dto.filled_by);
  return {
    id: dto.section_id == null ? '' : String(dto.section_id),
    title: dto.title ?? '',
    order: dto.order ?? 0,
    required: dto.is_required ?? false,
    filledBy,
    filledByLabel: FILLED_BY_LABEL[filledBy],
    questions: [...(dto.questions ?? [])].sort(byOrder).map(toQuestion),
  };
}

function toDetail(dto: TemplateTreeResponse): LiveTemplateDetail {
  const sections = [...(dto.sections ?? [])].sort(byOrder).map(toSection);
  const questionCount = sections.reduce(
    (count, section) => count + section.questions.filter((question) => !NO_ANSWER_TYPES.has(question.type)).length,
    0,
  );
  return { ...toTemplate(dto), sections, questionCount };
}

/** AD-30. One page of the backend's largest size; a clinic has a handful of templates. Newest first, as the backend sorts. */
export async function listLiveTemplates(filter: LiveTemplateFilter): Promise<LiveTemplate[]> {
  const page = await formTemplateService.listTemplates({
    query: { page: 1, limit: PAGE_LIMIT, ...(filter === 'all' ? {} : { is_active: filter === 'active' }) },
  });
  return (page.content ?? []).map(toTemplate);
}

/** AD-31 and AD-32: the template with its sections and questions, sorted by `order`. */
export async function getLiveTemplate(id: string): Promise<LiveTemplateDetail> {
  return toDetail(await formTemplateService.getTemplateTree({ params: { id } }));
}

// --- Create, edit, delete (task 6.10) ------------------------------------------------------------------------------------------

const STATUS_OPTIONS = [TEMPLATE_ACTIVE_LABEL, TEMPLATE_INACTIVE_LABEL] as const;

function formFields(editing: boolean): EntityFormField[] {
  return [
    {
      key: 'code',
      label: 'Mã template',
      placeholder: 'Ví dụ MAN-KHAM-DAU-V2',
      autoCapitalize: 'characters',
      readOnly: editing,
    },
    { key: 'name', label: 'Tên template', placeholder: 'Ví dụ Mày đay mạn · Khám lần đầu' },
    { key: 'description', label: 'Mô tả', multiline: true },
    { key: 'version', label: 'Phiên bản', placeholder: 'Ví dụ 1.0' },
    { key: 'status', label: 'Trạng thái', kind: 'select', options: STATUS_OPTIONS },
  ];
}

/** The fields of the template form sheet: the code is typed once, when creating; the backend never changes it. */
export const TEMPLATE_FORM_FIELDS = { create: formFields(false), edit: formFields(true) };

/** Values of the template form sheet. `status` is one of the two labels above. */
export function emptyTemplateValues(): EntityFormValues {
  return { code: '', name: '', description: '', version: '1.0', status: TEMPLATE_ACTIVE_LABEL };
}

export function templateFormValues(template: LiveTemplate): EntityFormValues {
  return {
    code: template.id,
    name: template.name,
    description: template.description,
    version: template.version,
    status: template.active ? TEMPLATE_ACTIVE_LABEL : TEMPLATE_INACTIVE_LABEL,
  };
}

/** Checks the form on the phone with the backend's own rules, so the error shows under the field. */
function readForm(values: EntityFormValues, creating: boolean) {
  const code = (values.code ?? '').trim();
  const name = (values.name ?? '').trim();
  const version = (values.version ?? '').trim();
  const fields: Record<string, string> = {};
  if (creating) {
    if (code === '') {
      fields.code = 'Nhập mã template.';
    } else if (code.length > CODE_MAX) {
      fields.code = `Mã dài tối đa ${CODE_MAX} ký tự.`;
    } else if (!CODE_PATTERN.test(code)) {
      fields.code = 'Mã chỉ gồm chữ không dấu, số, dấu gạch dưới và gạch ngang.';
    } else if (code.toLowerCase() === 'all') {
      fields.code = 'Không dùng được mã "all".';
    }
  }
  if (name === '') {
    fields.name = 'Nhập tên template.';
  } else if (name.length > NAME_MAX) {
    fields.name = `Tên dài tối đa ${NAME_MAX} ký tự.`;
  }
  if (version === '') {
    fields.version = 'Nhập phiên bản, ví dụ 1.0.';
  } else if (version.length > VERSION_MAX) {
    fields.version = `Phiên bản dài tối đa ${VERSION_MAX} ký tự.`;
  }
  if (Object.keys(fields).length > 0) {
    throw new AdminFieldError(fields);
  }
  return {
    code,
    name,
    description: (values.description ?? '').trim(),
    version,
    active: values.status !== TEMPLATE_INACTIVE_LABEL,
  };
}

/**
 * The backend sends a conflict as HTTP 409 with only the generic code 1005 and no `error_key` (BE-23), so a 409 is read by
 * what the call can conflict on: a code already taken when creating, records made from the template when deleting.
 */
function isConflict(error: unknown, key: string): boolean {
  return error instanceof ApiError && (error.errorKey === key || (error.errorKey === undefined && error.status === 409));
}

/** Creates the template, or edits it when `id` is given. The code cannot change once the template exists. */
export async function saveLiveTemplate(values: EntityFormValues, id?: string): Promise<LiveTemplate> {
  const form = readForm(values, id === undefined);
  if (id === undefined) {
    try {
      return toTemplate(
        await formTemplateService.createTemplate({
          body: {
            code_template: form.code,
            name: form.name,
            ...(form.description === '' ? {} : { description: form.description }),
            version: form.version,
            is_active: form.active,
          },
        }),
      );
    } catch (error) {
      if (isConflict(error, 'TEMPLATE_CODE_ALREADY_EXISTS')) {
        throw new AdminFieldError({ code: 'Mã này đã có template khác dùng.' }, undefined, 'TEMPLATE_CODE_ALREADY_EXISTS');
      }
      throw error;
    }
  }
  return toTemplate(
    await formTemplateService.updateTemplate({
      params: { id },
      body: { name: form.name, description: form.description, version: form.version, is_active: form.active },
    }),
  );
}

/** "Đang dùng" (doctors can pick it for a new record) or "Ngừng dùng" (records made from it keep it). */
export async function setLiveTemplateActive(id: string, active: boolean): Promise<LiveTemplate> {
  return toTemplate(await formTemplateService.updateTemplate({ params: { id }, body: { is_active: active } }));
}

/** A template that records were made from cannot be deleted: it can only be set to "Ngừng dùng". */
export async function deleteLiveTemplate(id: string): Promise<void> {
  try {
    await formTemplateService.deleteTemplate({ params: { id } });
  } catch (error) {
    if (isConflict(error, 'TEMPLATE_IN_USE')) {
      throw new ApiError(
        'Đã có hồ sơ bệnh án tạo từ template này nên không xoá được. Hãy chuyển sang "Ngừng dùng".',
        409,
        undefined,
        'TEMPLATE_IN_USE',
      );
    }
    throw error;
  }
}

// --- Preview (AD-32) -----------------------------------------------------------------------------------------------------------

const INPUT_HINT: Record<string, string> = {
  text: 'Ô nhập chữ',
  number: 'Ô nhập số',
  date: 'Chọn ngày',
  image_upload: 'Chụp hoặc chọn ảnh',
  mix_text_image: 'Ô nhập chữ, kèm ảnh',
};

/**
 * The questions one audience fills in, in order: the patient sees the sections filled by the patient or both, the doctor
 * those filled by the doctor or both. Conditions (`show_if_answer`, `condition_rules`) are not applied: every question shows.
 */
export function previewQuestions(detail: LiveTemplateDetail, audience: 'patient' | 'doctor'): PreviewQuestion[] {
  const questions: PreviewQuestion[] = [];
  detail.sections
    .filter((section) => section.filledBy === 'both' || section.filledBy === audience)
    .forEach((section, sectionIndex) => {
      for (const question of section.questions) {
        const hint = question.placeholder !== '' ? question.placeholder : INPUT_HINT[question.type];
        questions.push({
          number: questions.length + 1,
          section: `${sectionIndex + 1}. ${section.title}`.toUpperCase(),
          text: question.required ? `${question.text} *` : question.text,
          options: question.options.map((option) => ({ label: option.text, reveals: null })),
          ...(question.options.length === 0 && hint ? { hint } : {}),
          ...(question.helpText !== '' ? { help: question.helpText } : {}),
        });
      }
    });
  return questions;
}
