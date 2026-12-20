import type { AnswerItemRequest, AnswerResponse, QuestionResponse, TemplateTreeResponse } from '@/shared/api/generated/schema';
import * as answerImageService from '@/shared/api/services/answer-image';
import * as formRecordService from '@/shared/api/services/form-record';
import * as formTemplateService from '@/shared/api/services/form-template';
import { uploadRecordFile, type PickedFile } from '@/doctor/api/record-files';
import { formatDay, parseDayInput } from '@/doctor/components/medical-record/dates';

// The dynamic form of a record (FORM_*): the template the record follows (`GET /templates/{id}`: sections, questions,
// choices) and the answers kept per question (`GET` and `PUT /medical_records/{id}/answers`). The backend checks the
// shape of each answer by the type of its question; the types are mapped here.

export type QuestionKind = 'text' | 'date' | 'number' | 'radio' | 'checkbox' | 'mixTextImage' | 'imageUpload' | 'label';

export type FormChoice = {
  /** Number the backend wants in `question_option_id` (radio). */
  id: number;
  /** Text the backend wants in a checkbox array. */
  value: string;
  label: string;
  /** The choice asks for a free text next to it ("Khác: ..."). */
  extraText: boolean;
};

export type FormQuestion = {
  id: string;
  text: string;
  kind: QuestionKind;
  placeholder: string;
  help: string;
  required: boolean;
  choices: FormChoice[];
};

export type FormSection = {
  id: string;
  title: string;
  /** 'patient', 'doctor' or 'both'. */
  filledBy: string;
  required: boolean;
  questions: FormQuestion[];
};

export type RecordForm = {
  templateId: string;
  name: string;
  version: string;
  sections: FormSection[];
};

/** What the doctor has typed or chosen for each question, as strings the inputs hold. */
export type FormAnswer = {
  /** text, date ("DD/MM/YYYY") and number. */
  text: string;
  /** radio: the chosen choice id, '' for none. */
  choice: string;
  /** checkbox: the chosen choice values. */
  choices: string[];
  /** The free text of a radio or checkbox choice that allows it. */
  extra: string;
};

export type FormDraft = Record<string, FormAnswer>;

const KINDS: Record<string, QuestionKind> = {
  text: 'text',
  date: 'date',
  number: 'number',
  radio: 'radio',
  checkbox: 'checkbox',
  mix_text_image: 'mixTextImage',
  image_upload: 'imageUpload',
  label: 'label',
};

function toQuestion(dto: QuestionResponse): FormQuestion | undefined {
  // `group_questions` is a container with no answer of its own: its children are listed in the section.
  const kind = KINDS[dto.type_question ?? ''];
  if (!kind || !dto.question_id) {
    return undefined;
  }
  return {
    id: dto.question_id,
    text: dto.question_text ?? '',
    kind,
    placeholder: dto.placeholder ?? '',
    help: dto.help_text ?? '',
    required: dto.is_required === true,
    choices: (dto.options ?? [])
      .slice()
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
      .map((option) => ({
        id: option.id ?? 0,
        value: option.option_value ?? '',
        label: option.option_text ?? '',
        extraText: option.has_text_input === true,
      })),
  };
}

function toForm(dto: TemplateTreeResponse): RecordForm {
  return {
    templateId: dto.code_template ?? '',
    name: dto.name ?? '',
    version: dto.version ?? '',
    sections: (dto.sections ?? [])
      .slice()
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
      .map((section) => ({
        id: String(section.section_id ?? ''),
        title: section.title ?? '',
        filledBy: section.filled_by ?? 'both',
        required: section.is_required === true,
        questions: (section.questions ?? [])
          .slice()
          .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
          .map(toQuestion)
          .filter((question): question is FormQuestion => question !== undefined),
      })),
  };
}

/** The template a record follows, with its sections and questions in order. */
export async function getRecordForm(templateId: string): Promise<RecordForm> {
  return toForm(await formTemplateService.getTemplateTree({ params: { id: templateId } }));
}

/** The answers already saved for the record, by question id. */
export async function getRecordAnswers(recordId: string): Promise<Record<string, AnswerResponse>> {
  const answers = await formRecordService.getAnswers({ params: { id: recordId } });
  return Object.fromEntries((answers ?? []).filter((answer) => answer.question_id).map((answer) => [answer.question_id as string, answer]));
}

const EMPTY: FormAnswer = { text: '', choice: '', choices: [], extra: '' };

export function emptyAnswer(): FormAnswer {
  return { ...EMPTY, choices: [] };
}

/** The draft the form starts from: the saved answers, in the form the inputs hold. */
export function toDraft(form: RecordForm, saved: Record<string, AnswerResponse>): FormDraft {
  const draft: FormDraft = {};
  for (const question of form.sections.flatMap((section) => section.questions)) {
    const answer = saved[question.id];
    const value = answer?.answer_value as unknown;
    const next = emptyAnswer();
    if (answer) {
      switch (question.kind) {
        case 'date':
          next.text = formatDay(answer.answer_text ?? null);
          break;
        case 'number':
          next.text = typeof value === 'number' ? String(value) : '';
          break;
        case 'radio':
          next.choice = answer.question_option_id != null ? String(answer.question_option_id) : '';
          next.extra = answer.answer_text ?? '';
          break;
        case 'checkbox':
          next.choices = Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
          next.extra = answer.answer_text ?? '';
          break;
        default:
          next.text = answer.answer_text ?? '';
      }
    }
    draft[question.id] = next;
  }
  return draft;
}

export type FormErrors = Record<string, string>;

/**
 * The body of the save, or the message of each wrong question. Every answerable question is sent: an empty one deletes
 * its saved answer, which is how a value is cleared. The backend refuses a free text next to a choice that does not allow
 * it, so the text is sent only for a chosen choice that does.
 */
export function toItems(form: RecordForm, draft: FormDraft): { items: AnswerItemRequest[]; errors: FormErrors } {
  const items: AnswerItemRequest[] = [];
  const errors: FormErrors = {};
  for (const question of form.sections.flatMap((section) => section.questions)) {
    const answer = draft[question.id] ?? emptyAnswer();
    const text = answer.text.trim();
    switch (question.kind) {
      case 'text':
      case 'mixTextImage':
        items.push({ question_id: question.id, answer_text: text || undefined } as AnswerItemRequest);
        break;
      case 'date': {
        const day = text ? parseDayInput(text) : undefined;
        if (text && !day) {
          errors[question.id] = 'Nhập ngày dạng 25/12/2026.';
        }
        items.push({ question_id: question.id, answer_text: day ?? undefined } as AnswerItemRequest);
        break;
      }
      case 'number': {
        const value = Number(text.replace(',', '.'));
        if (text && !Number.isFinite(value)) {
          errors[question.id] = 'Nhập một số.';
        }
        items.push({ question_id: question.id, answer_value: text ? value : undefined } as AnswerItemRequest);
        break;
      }
      case 'radio': {
        const chosen = question.choices.find((choice) => String(choice.id) === answer.choice);
        const extra = chosen?.extraText ? answer.extra.trim() : '';
        items.push({
          question_id: question.id,
          question_option_id: chosen?.id,
          answer_text: extra || undefined,
        } as AnswerItemRequest);
        break;
      }
      case 'checkbox': {
        const extra = question.choices.some((choice) => choice.extraText && answer.choices.includes(choice.value)) ? answer.extra.trim() : '';
        items.push({
          question_id: question.id,
          answer_value: answer.choices.length > 0 ? answer.choices : undefined,
          answer_text: extra || undefined,
        } as AnswerItemRequest);
        break;
      }
      default:
        // label and image_upload carry no value the doctor types.
        break;
    }
    if (question.required && !errors[question.id] && !isFilled(question, answer)) {
      errors[question.id] = 'Câu này bắt buộc.';
    }
  }
  return { items, errors };
}

function isFilled(question: FormQuestion, answer: FormAnswer): boolean {
  switch (question.kind) {
    case 'radio':
      return answer.choice !== '';
    case 'checkbox':
      return answer.choices.length > 0;
    case 'label':
    case 'imageUpload':
      return true;
    default:
      return answer.text.trim() !== '';
  }
}

/**
 * `POST /medical_records` (MEDICAL_RECORDS_CREATE_FORM_RECORD): a record that follows a form template. Unlike
 * `POST /patients/{id}/medical-records` it takes no diagnosis or onset: those are answered in the form. Resolves to the id
 * of the new record. A patient with an open record throws the same `ApiError` as the other way of creating one.
 */
export async function createFormRecord(input: { patientId: string; type: 'CAP' | 'MAN'; templateId: string }): Promise<string> {
  const dto = await formRecordService.createFormRecord({
    // `answers` is required by the API design; the record starts empty and the answers are saved from its form.
    body: { template_id: input.templateId, loai_benh_an: input.type, patient_id: Number(input.patientId), answers: [] },
  });
  return String(dto.medical_record_id);
}

/** The saved answers by question id with the row id of each: a photo is linked to the row, not to the question. */
export function answerIds(saved: Record<string, AnswerResponse>): Record<string, number> {
  return Object.fromEntries(Object.entries(saved).filter(([, answer]) => answer.id != null).map(([question, answer]) => [question, answer.id as number]));
}

export type AnswerImage = {
  /** Id of the link (`DELETE /answer-images/{id}`), not of the file. */
  id: number;
  /** A short-lived signed link: read it again from the list rather than keeping it. */
  url: string;
  name: string;
};

/** `GET /answer-images/{answer_id}`: the photos linked to one answer. */
export async function listAnswerImages(answerId: number): Promise<AnswerImage[]> {
  const items = await answerImageService.getAnswerImages({ params: { answer_id: answerId } });
  return (items ?? []).map((item) => ({ id: item.id ?? 0, url: item.attachment?.file_url ?? '', name: item.attachment?.file_name ?? '' }));
}

/** `DELETE /answer-images/{id}`: unlinks a photo from the answer; the file stays in the record's files. */
export async function removeAnswerImage(linkId: number): Promise<void> {
  await answerImageService.deleteAnswerImage({ params: { id: linkId } });
}

/**
 * Adds a photo to a question. The backend links a photo to an answer row, so the row is made first (an image question's
 * empty answer, or the text typed so far for a text-with-photo question) unless it exists; the file is then uploaded with
 * the purpose `answer_image` (the backend refuses any other) and linked. Resolves to the id of the answer row.
 */
export async function addAnswerImage(
  recordId: string,
  question: Pick<FormQuestion, 'id' | 'kind'>,
  text: string,
  file: PickedFile,
  knownAnswerId?: number,
): Promise<number> {
  let answerId = knownAnswerId;
  if (answerId === undefined) {
    const item = { question_id: question.id, answer_text: question.kind === 'mixTextImage' && text.trim() ? text.trim() : undefined } as AnswerItemRequest;
    await saveRecordAnswers(recordId, [item]);
    answerId = (await getRecordAnswers(recordId))[question.id]?.id;
    if (answerId === undefined) {
      throw new Error('Không tạo được dòng trả lời cho câu hỏi này.');
    }
  }
  const attachmentId = await uploadRecordFile(recordId, file, 'answer_image', '');
  await answerImageService.createAnswerImage({ body: { answer_id: answerId, attachment_id: attachmentId } });
  return answerId;
}

/** `PUT /medical_records/{id}/answers`; resolves with the number of answers the backend counted. */
export async function saveRecordAnswers(recordId: string, items: AnswerItemRequest[]): Promise<number> {
  const result = await formRecordService.upsertAnswers({ params: { id: recordId }, body: { answers: items } });
  return result.count ?? items.length;
}
