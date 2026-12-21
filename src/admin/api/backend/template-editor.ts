import { AdminFieldError } from '@/admin/api/backend/errors';
import {
  FILLED_BY_LABEL,
  QUESTION_TYPE_LABEL,
  type FilledBy,
  type LiveOption,
  type LiveQuestion,
  type LiveSection,
  type LiveTemplateDetail,
} from '@/admin/api/backend/templates';
import type { EntityFormField, EntityFormValues } from '@/admin/components/entity-form-sheet';
import { ApiError } from '@/shared/api/client';
import type { CreateOptionRequest, UpdateOptionRequest } from '@/shared/api/generated/schema';
import * as formTemplateService from '@/shared/api/services/form-template';

// Tasks 6.11 and 7.14: add, edit, delete and move the sections and questions of a template, for the structure card of AD-31.
// Backend only. `show_if_answer` and `condition_rules` are not edited here, so an edit sends neither and the backend keeps what
// is stored. A question or section that already has answers is refused by the backend (HTTP 409,
// without the name of the error), so a 409 is read by the call that failed.

// --- Sections -------------------------------------------------------------------------------------------------------------------

const FILLED_BY_VALUES: FilledBy[] = ['patient', 'doctor', 'both'];
const REQUIRED_LABEL = 'Bắt buộc';
const OPTIONAL_LABEL = 'Không bắt buộc';

export const SECTION_FORM_FIELDS: EntityFormField[] = [
  { key: 'title', label: 'Tên phần', placeholder: 'Ví dụ Tiền sử bệnh' },
  { key: 'filledBy', label: 'Ai điền', kind: 'select', options: FILLED_BY_VALUES.map((value) => FILLED_BY_LABEL[value]) },
  { key: 'required', label: 'Bắt buộc', kind: 'select', options: [REQUIRED_LABEL, OPTIONAL_LABEL] },
];

export function sectionFormValues(section?: LiveSection): EntityFormValues {
  return {
    title: section?.title ?? '',
    filledBy: FILLED_BY_LABEL[section?.filledBy ?? 'both'],
    required: section?.required ? REQUIRED_LABEL : OPTIONAL_LABEL,
  };
}

function readSection(values: EntityFormValues) {
  const title = (values.title ?? '').trim();
  if (title === '') {
    throw new AdminFieldError({ title: 'Nhập tên phần.' });
  }
  return {
    title,
    filled_by: FILLED_BY_VALUES.find((value) => FILLED_BY_LABEL[value] === values.filledBy) ?? 'both',
    is_required: values.required === REQUIRED_LABEL,
  };
}

function nextOrder(orders: number[]): number {
  return orders.length === 0 ? 1 : Math.max(...orders) + 1;
}

/** One place up or down. */
export type MoveStep = -1 | 1;

/**
 * The list after the item at `index` changed places with its neighbour, each item with its new `order`. The two swap their
 * orders and nothing else changes; a list with equal orders, which a swap would not move, is numbered again from 1.
 */
function moved<T extends { order: number }>(items: T[], index: number, step: MoveStep): T[] {
  const target = index + step;
  if (index < 0 || target < 0 || target >= items.length) {
    return items;
  }
  const next = [...items];
  [next[index], next[target]] = [next[target], next[index]];
  const distinct = items.every((item, position) => position === 0 || item.order > items[position - 1].order);
  return next.map((item, position) => {
    const order = distinct ? items[position].order : position + 1;
    return item.order === order ? item : { ...item, order };
  });
}

/** The items of `next` whose `order` is not the one the backend has. */
function reordered<T extends { id: string; order: number }>(items: T[], next: T[]): T[] {
  return next.filter((item) => items.find((candidate) => candidate.id === item.id)?.order !== item.order);
}

const MOVE_CONFLICT = 'Template đang được người khác sửa. Thử lại sau ít phút.';

/**
 * Moves a section one place up or down (FORM_UPDATE_SECTION, one call per section that moves) and resolves with the template
 * in its new order. The calls are not one transaction: when one fails, read the template again.
 */
export async function moveSection(template: LiveTemplateDetail, sectionId: string, step: MoveStep): Promise<LiveTemplateDetail> {
  const { sections } = template;
  const next = moved(sections, sections.findIndex((section) => section.id === sectionId), step);
  for (const section of reordered(sections, next)) {
    try {
      await formTemplateService.updateSection({ params: { section_id: Number(section.id) }, body: { order: section.order } });
    } catch (error) {
      throw conflictAs(error, MOVE_CONFLICT);
    }
  }
  return { ...template, sections: next };
}

/** Adds a section at the end of the template, or edits section `sectionId`. */
export async function saveSection(template: LiveTemplateDetail, values: EntityFormValues, sectionId?: string): Promise<void> {
  const body = readSection(values);
  if (sectionId === undefined) {
    await formTemplateService.createSection({
      params: { template_id: template.id },
      body: { ...body, order: nextOrder(template.sections.map((section) => section.order)) },
    });
    return;
  }
  try {
    await formTemplateService.updateSection({ params: { section_id: Number(sectionId) }, body });
  } catch (error) {
    throw conflictAs(error, 'Phần này đã có câu trả lời trong hồ sơ nên không sửa được.');
  }
}

/** Deletes a section with its questions. The backend refuses one that has answers. */
export async function deleteSection(sectionId: string): Promise<void> {
  try {
    await formTemplateService.deleteSection({ params: { section_id: Number(sectionId) } });
  } catch (error) {
    throw conflictAs(error, 'Phần này đã có câu trả lời trong hồ sơ, hoặc có câu hỏi đang là câu hỏi cha của câu hỏi khác, nên không xoá được.');
  }
}

// --- Questions ------------------------------------------------------------------------------------------------------------------

/** The question types the doctor's form can show (`record-forms.ts`); the others are not offered. */
const QUESTION_TYPES = ['text', 'number', 'date', 'radio', 'checkbox', 'mix_text_image', 'image_upload', 'label'] as const;
type QuestionType = (typeof QUESTION_TYPES)[number];

const TYPE_OPTIONS = QUESTION_TYPES.map((type) => QUESTION_TYPE_LABEL[type]);
/** Types that take a list of choices; the backend refuses choices on any other. */
const CHOICE_TYPES: readonly string[] = ['radio', 'checkbox'];
/** Types that hold no answer, so they cannot be required. */
const NO_ANSWER_TYPES: readonly string[] = ['label'];

export const QUESTION_FORM_FIELDS: EntityFormField[] = [
  { key: 'text', label: 'Nội dung câu hỏi', multiline: true },
  { key: 'type', label: 'Loại câu hỏi', kind: 'select', options: TYPE_OPTIONS },
  { key: 'required', label: 'Bắt buộc', kind: 'select', options: [REQUIRED_LABEL, OPTIONAL_LABEL] },
  { key: 'placeholder', label: 'Chữ gợi ý trong ô nhập (không bắt buộc)' },
  { key: 'helpText', label: 'Hướng dẫn dưới câu hỏi (không bắt buộc)', multiline: true },
  { key: 'options', label: 'Lựa chọn, mỗi dòng một lựa chọn (chỉ cho "Chọn một" và "Chọn nhiều")', multiline: true },
];

/** True for a question the editor can change: the type is one it offers. */
export function isEditableQuestion(question: LiveQuestion): boolean {
  return (QUESTION_TYPES as readonly string[]).includes(question.type);
}

/** The values of the question form. `sectionId` rides along as a hidden value: the form has no field for it. */
export function questionFormValues(sectionId: string, question?: LiveQuestion): EntityFormValues {
  return {
    sectionId,
    text: question?.text ?? '',
    type: QUESTION_TYPE_LABEL[question?.type ?? 'text'],
    required: question?.required ? REQUIRED_LABEL : OPTIONAL_LABEL,
    placeholder: question?.placeholder ?? '',
    helpText: question?.helpText ?? '',
    options: (question?.options ?? []).map((option) => option.text).join('\n'),
  };
}

function typeOf(label: string | undefined): QuestionType {
  return QUESTION_TYPES.find((type) => QUESTION_TYPE_LABEL[type] === label) ?? 'text';
}

type QuestionForm = {
  text: string;
  type: QuestionType;
  required: boolean;
  placeholder: string;
  helpText: string;
  lines: string[];
};

function readQuestion(values: EntityFormValues): QuestionForm {
  const fields: Record<string, string> = {};
  const text = (values.text ?? '').trim();
  if (text === '') {
    fields.text = 'Nhập nội dung câu hỏi.';
  }
  const type = typeOf(values.type);
  const lines = (values.options ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '');
  if (type === 'radio' && lines.length < 2) {
    fields.options = 'Câu hỏi "Chọn một" cần ít nhất 2 lựa chọn.';
  } else if (type === 'checkbox' && lines.length < 1) {
    fields.options = 'Câu hỏi "Chọn nhiều" cần ít nhất 1 lựa chọn.';
  } else if (!CHOICE_TYPES.includes(type) && lines.length > 0) {
    fields.options = 'Chỉ câu hỏi "Chọn một" và "Chọn nhiều" mới có lựa chọn. Xoá các dòng này hoặc đổi loại câu hỏi.';
  } else if (new Set(lines).size !== lines.length) {
    fields.options = 'Có lựa chọn bị lặp lại.';
  }
  if (Object.keys(fields).length > 0) {
    throw new AdminFieldError(fields);
  }
  return {
    text,
    type,
    required: values.required === REQUIRED_LABEL && !NO_ANSWER_TYPES.includes(type),
    placeholder: (values.placeholder ?? '').trim(),
    helpText: (values.helpText ?? '').trim(),
    lines,
  };
}

/** A code for a new question: the backend asks for one (letters, digits, "-" and "_", up to 50) and the admin never types it. */
function newQuestionId(): string {
  return `Q-${Date.now().toString(36).toUpperCase()}${Math.floor(Math.random() * 1296).toString(36).toUpperCase()}`;
}

/** A choice the question already has, sent back unchanged at place `order`. */
function keptOption(option: LiveOption, order: number): UpdateOptionRequest {
  return {
    ...(option.id !== '' ? { id: Number(option.id) } : {}),
    option_text: option.text,
    option_value: option.value,
    order,
    ...(option.hasTextInput ? { has_text_input: true } : {}),
    ...(option.triggerImageUpload ? { trigger_image_upload: true } : {}),
    ...(option.imageUploadLabel !== '' ? { image_upload_label: option.imageUploadLabel } : {}),
  };
}

/** The choices of an edited question: a line that matches an existing choice keeps its id and value, a new line gets its own. */
function editedOptions(lines: string[], existing: LiveQuestion['options']): UpdateOptionRequest[] {
  const free = [...existing];
  return lines.map((line, index) => {
    const matchAt = free.findIndex((option) => option.text === line);
    const kept = matchAt === -1 ? undefined : free.splice(matchAt, 1)[0];
    return kept ? keptOption(kept, index + 1) : { option_text: line, option_value: line, order: index + 1 };
  });
}

/** Adds a question at the end of its section, or edits question `questionId`. */
export async function saveQuestion(template: LiveTemplateDetail, values: EntityFormValues, questionId?: string): Promise<void> {
  const form = readQuestion(values);
  const sectionId = values.sectionId ?? '';
  const section = template.sections.find((candidate) => candidate.id === sectionId);

  if (questionId === undefined) {
    const options: CreateOptionRequest[] = form.lines.map((line, index) => ({ option_text: line, option_value: line, order: index + 1 }));
    try {
      await formTemplateService.createQuestion({
        params: { section_id: Number(sectionId) },
        body: {
          question_id: newQuestionId(),
          question_text: form.text,
          type_question: form.type,
          order: nextOrder((section?.questions ?? []).map((question) => question.order)),
          is_required: form.required,
          ...(form.placeholder === '' ? {} : { placeholder: form.placeholder }),
          ...(form.helpText === '' ? {} : { help_text: form.helpText }),
          // Required by the design, also for a text question, which has none.
          options,
        },
      });
    } catch (error) {
      throw conflictAs(error, 'Không tạo được câu hỏi vì mã tự sinh bị trùng. Bấm Lưu lại một lần nữa.');
    }
    return;
  }

  const existing = section?.questions.find((question) => question.id === questionId);
  try {
    await formTemplateService.updateQuestion({
      params: { question_id: questionId },
      body: {
        question_text: form.text,
        type_question: form.type,
        is_required: form.required,
        // An empty text clears the field on the backend.
        placeholder: form.placeholder,
        help_text: form.helpText,
        // Always sent: a question changed from "Chọn một" to a text question must drop its choices.
        options: editedOptions(form.lines, existing?.options ?? []),
      },
    });
  } catch (error) {
    throw conflictAs(
      error,
      'Câu hỏi này đã có câu trả lời trong hồ sơ nên không đổi được loại câu hỏi, không đổi tên hay xoá lựa chọn đã có người chọn. Sửa nội dung, hướng dẫn hoặc thêm lựa chọn mới thì được.',
    );
  }
}

/** Moves a question one place up or down in its section, as `moveSection` does for a section. */
export async function moveQuestion(
  template: LiveTemplateDetail,
  sectionId: string,
  questionId: string,
  step: MoveStep,
): Promise<LiveTemplateDetail> {
  const questions = template.sections.find((section) => section.id === sectionId)?.questions ?? [];
  const next = moved(questions, questions.findIndex((question) => question.id === questionId), step);
  for (const question of reordered(questions, next)) {
    try {
      await formTemplateService.updateQuestion({
        params: { question_id: question.id },
        // `options` is required by the design, and a choice left out of it is deleted: send them all back.
        body: { order: question.order, options: question.options.map((option, index) => keptOption(option, index + 1)) },
      });
    } catch (error) {
      throw conflictAs(error, MOVE_CONFLICT);
    }
  }
  return {
    ...template,
    sections: template.sections.map((section) => (section.id === sectionId ? { ...section, questions: next } : section)),
  };
}

/** Deletes a question. The backend refuses one that has answers or is the parent of another question. */
export async function deleteQuestion(questionId: string): Promise<void> {
  try {
    await formTemplateService.deleteQuestion({ params: { question_id: questionId } });
  } catch (error) {
    throw conflictAs(error, 'Câu hỏi này đã có câu trả lời trong hồ sơ, hoặc đang là câu hỏi cha của câu hỏi khác, nên không xoá được.');
  }
}

/** A 409 of the backend with `message` in Vietnamese; any other error unchanged. */
function conflictAs(error: unknown, message: string): unknown {
  if (error instanceof ApiError && error.status === 409) {
    return new ApiError(message, 409, error.code, error.errorKey);
  }
  return error;
}
