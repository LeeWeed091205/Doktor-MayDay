import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import {
  answerIds,
  emptyAnswer,
  getRecordAnswers,
  getRecordForm,
  patientForm,
  saveRecordAnswers,
  toDraft,
  toggleChoice,
  toItems,
  visibleQuestionIds,
  type FormAnswer,
  type FormDraft,
  type FormErrors,
  type FormQuestion,
  type RecordForm as RecordFormModel,
} from '@/doctor/api/record-forms';
import { AnswerImages } from '@/doctor/components/medical-record/answer-images';
import { LoadError } from '@/doctor/components/medical-record/load-error';
import { PartCard, type PartTone } from '@/doctor/components/medical-record/part-card';
import { ChoiceGroup } from '@/doctor/components/records/choice-group';
import { ApiError, isApiError } from '@/shared/api/client';
import { ResponseCode } from '@/shared/api/response-codes';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { Checkbox } from '@/shared/components/ui/checkbox';
import { TextField } from '@/shared/components/ui/text-field';
import { Colors } from '@/shared/constants/theme';

const TONES: PartTone[] = ['purple', 'cyan', 'warning', 'success', 'primary'];

type LoadState =
  | { kind: 'loading' }
  | { kind: 'error'; error: unknown }
  // `ids`: the row of each saved answer, which a photo is linked to.
  | { kind: 'ready'; form: RecordFormModel; draft: FormDraft; ids: Record<string, number> };

type SaveState = { kind: 'idle' } | { kind: 'saving' } | { kind: 'saved'; count: number } | { kind: 'error'; message: string };

type RecordFormProps = {
  recordId: string;
  templateId: string;
  /** A closed record: the answers show but nothing is saved. */
  readOnly: boolean;
  /** Who fills it in. A patient sees and saves only the sections meant for them (task 7.12). */
  audience?: 'doctor' | 'patient';
};

/** Why a patient's save was refused. Their input stays on the screen either way. */
function patientSaveMessage(error: unknown): string {
  if (isApiError(error, ResponseCode.ACCESS_DENIED)) {
    return 'Có mục không dành cho bạn nên chưa lưu được. Đóng màn này rồi mở lại.';
  }
  if (isApiError(error, ResponseCode.CONFLICT)) {
    return 'Hồ sơ đã đóng hoặc mẫu khai báo đang được sửa, nên chưa lưu được. Bạn thử lại sau.';
  }
  return error instanceof ApiError ? error.message : 'Không lưu được. Thử lại sau.';
}

/**
 * The dynamic form of a record: the sections and questions of its template, drawn by question type, filled from the
 * answers already saved and saved in one request (`PUT /medical_records/{id}/answers`). A follow-up question shows only for
 * the answer it waits for, and "Không có" clears the other choices (task 7.19).
 */
export function RecordForm({ recordId, templateId, readOnly, audience = 'doctor' }: RecordFormProps) {
  const forPatient = audience === 'patient';
  const [state, setState] = useState<LoadState>({ kind: 'loading' });
  const [errors, setErrors] = useState<FormErrors>({});
  const [save, setSave] = useState<SaveState>({ kind: 'idle' });

  const load = useCallback(() => {
    let active = true;
    Promise.all([getRecordForm(templateId), getRecordAnswers(recordId)])
      .then(([whole, saved]) => {
        const form = forPatient ? patientForm(whole) : whole;
        if (active) setState({ kind: 'ready', form, draft: toDraft(form, saved), ids: answerIds(saved) });
      })
      .catch((error: unknown) => active && setState({ kind: 'error', error }));
    return () => {
      active = false;
    };
  }, [recordId, templateId, forPatient]);

  useEffect(() => load(), [load]);

  if (state.kind === 'loading') {
    return <ActivityIndicator color={Colors.primary} accessibilityLabel="Đang tải biểu mẫu" />;
  }
  if (state.kind === 'error') {
    return (
      <LoadError
        title="Không tải được biểu mẫu"
        error={state.error}
        onRetry={() => {
          setState({ kind: 'loading' });
          load();
        }}
      />
    );
  }

  const { form, draft, ids } = state;
  const visible = visibleQuestionIds(form, draft);

  function keepAnswerId(question: FormQuestion, answerId: number) {
    setState((prev) => (prev.kind === 'ready' ? { ...prev, ids: { ...prev.ids, [question.id]: answerId } } : prev));
  }

  function change(question: FormQuestion, patch: Partial<FormAnswer>) {
    setState((prev) =>
      prev.kind === 'ready'
        ? { ...prev, draft: { ...prev.draft, [question.id]: { ...(prev.draft[question.id] ?? emptyAnswer()), ...patch } } }
        : prev,
    );
    setErrors((prev) => ({ ...prev, [question.id]: '' }));
    setSave((prev) => (prev.kind === 'saved' ? { kind: 'idle' } : prev));
  }

  async function handleSave() {
    const result = toItems(form, draft);
    setErrors(result.errors);
    if (Object.keys(result.errors).length > 0) {
      setSave({ kind: 'error', message: 'Còn câu chưa hợp lệ, xem các dòng báo đỏ.' });
      return;
    }
    setSave({ kind: 'saving' });
    try {
      setSave({ kind: 'saved', count: await saveRecordAnswers(recordId, result.items) });
    } catch (error) {
      const message = error instanceof ApiError ? error.message : 'Không lưu được. Thử lại sau.';
      setSave({ kind: 'error', message: forPatient ? patientSaveMessage(error) : message });
    }
  }

  const answerable = form.sections.some((section) => section.questions.some((question) => question.kind !== 'label'));
  if (!answerable) {
    return (
      <ThemedText themeColor="inkSecondary" style={styles.note}>
        Biểu mẫu “{form.name}” chưa có câu hỏi nào.
      </ThemedText>
    );
  }

  return (
    <View style={styles.form}>
      <ThemedText themeColor="inkSecondary" style={styles.note}>
        {form.name}
        {form.version ? ` · v${form.version.replace(/^v/i, '')}` : ''}
      </ThemedText>
      {form.sections.map((section, index) => {
        const questions = section.questions.filter((question) => visible.has(question.id));
        if (questions.length === 0 && section.questions.length > 0) {
          return null;
        }
        return (
          <PartCard
            key={section.id}
            title={section.title}
            icon={section.filledBy === 'doctor' ? 'MedicineBoxOutlined' : 'FormOutlined'}
            tone={TONES[index % TONES.length]}
            meta={!forPatient && section.filledBy === 'doctor' ? 'Bác sĩ điền' : undefined}>
            {questions.map((question) => (
              <Question
                key={question.id}
                question={question}
                answer={draft[question.id] ?? emptyAnswer()}
                error={errors[question.id]}
                readOnly={readOnly}
                recordId={recordId}
                answerId={ids[question.id]}
                onAnswerId={(answerId) => keepAnswerId(question, answerId)}
                onChange={(patch) => change(question, patch)}
              />
            ))}
          </PartCard>
        );
      })}
      {readOnly ? null : (
        <View style={styles.actions}>
          {save.kind === 'saved' ? (
            <ThemedText accessibilityLiveRegion="polite" themeColor="success" style={styles.status}>
              {forPatient ? 'Đã lưu khai báo. Bác sĩ xem được trong hồ sơ của bạn.' : `Đã lưu ${save.count} câu trả lời.`}
            </ThemedText>
          ) : null}
          {save.kind === 'error' ? (
            <ThemedText accessibilityLiveRegion="polite" themeColor="error" style={styles.status}>
              {save.message}
            </ThemedText>
          ) : null}
          <Button label={forPatient ? 'Lưu khai báo' : 'Lưu biểu mẫu'} loading={save.kind === 'saving'} onPress={handleSave} />
        </View>
      )}
    </View>
  );
}

type QuestionProps = {
  question: FormQuestion;
  answer: FormAnswer;
  error?: string;
  readOnly: boolean;
  recordId: string;
  /** Row id of the saved answer, which a photo is linked to. */
  answerId?: number;
  onAnswerId: (answerId: number) => void;
  onChange: (patch: Partial<FormAnswer>) => void;
};

function Question({ question, answer, error, readOnly, recordId, answerId, onAnswerId, onChange }: QuestionProps) {
  const label = question.required ? `${question.text} *` : question.text;

  switch (question.kind) {
    case 'label':
      return <ThemedText style={styles.heading}>{question.text}</ThemedText>;

    case 'imageUpload':
      return (
        <View style={styles.block}>
          <ThemedText style={styles.prompt}>{question.text}</ThemedText>
          <AnswerImages
            recordId={recordId}
            question={question}
            answerId={answerId}
            text=""
            readOnly={readOnly}
            onAnswerId={onAnswerId}
          />
        </View>
      );

    case 'radio': {
      const chosen = question.choices.find((choice) => String(choice.id) === answer.choice);
      return (
        <View style={styles.block}>
          <ThemedText style={styles.prompt}>{label}</ThemedText>
          <ChoiceGroup
            layout="list"
            accessibilityLabel={question.text}
            options={question.choices.map((choice) => ({ value: String(choice.id), label: choice.label }))}
            value={answer.choice || undefined}
            onChange={(value) => !readOnly && onChange({ choice: value })}
          />
          {chosen?.extraText ? (
            <TextField label="Ghi chú thêm" value={answer.extra} editable={!readOnly} onChangeText={(extra) => onChange({ extra })} />
          ) : null}
          {error ? <ThemedText themeColor="error" style={styles.error}>{error}</ThemedText> : null}
        </View>
      );
    }

    case 'checkbox': {
      const wantsExtra = question.choices.some((choice) => choice.extraText && answer.choices.includes(choice.value));
      return (
        <View style={styles.block}>
          <ThemedText style={styles.prompt}>{label}</ThemedText>
          {question.choices.map((choice) => (
            <Checkbox
              key={choice.id}
              label={choice.label}
              checked={answer.choices.includes(choice.value)}
              onChange={(checked) => !readOnly && onChange({ choices: toggleChoice(answer.choices, choice.value, checked) })}
            />
          ))}
          {wantsExtra ? (
            <TextField label="Ghi chú thêm" value={answer.extra} editable={!readOnly} onChangeText={(extra) => onChange({ extra })} />
          ) : null}
          {error ? <ThemedText themeColor="error" style={styles.error}>{error}</ThemedText> : null}
        </View>
      );
    }

    default:
      return (
        <TextField
          label={label}
          hint={question.help || undefined}
          error={error || undefined}
          value={answer.text}
          editable={!readOnly}
          placeholder={question.kind === 'date' ? 'DD/MM/YYYY' : question.placeholder || undefined}
          keyboardType={question.kind === 'number' ? 'decimal-pad' : 'default'}
          multiline={question.kind === 'mixTextImage'}
          onChangeText={(text) => onChange({ text })}
        />
      );
  }
}

const styles = StyleSheet.create({
  form: { gap: 12 },
  note: { fontSize: 14, lineHeight: 22 },
  block: { gap: 6 },
  prompt: { fontSize: 15, lineHeight: 22, fontWeight: 600 },
  heading: { fontSize: 16, lineHeight: 24, fontWeight: 700 },
  hint: { fontSize: 13, lineHeight: 20 },
  error: { fontSize: 13, lineHeight: 20 },
  actions: { gap: 8, paddingTop: 4 },
  status: { fontSize: 14, lineHeight: 22 },
});
