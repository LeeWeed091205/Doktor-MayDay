import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState, type ReactNode } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';

import { formatDay, formatMoment } from '@/doctor/components/medical-record/dates';
import { LoadError } from '@/doctor/components/medical-record/load-error';
import { PartCard } from '@/doctor/components/medical-record/part-card';
import {
  asksReasons,
  EMPTY_ANSWERS,
  getMyPreVisitReport,
  QUESTION_MAX,
  saveMyPreVisitReport,
  SIDE_EFFECTS_MAX,
  validateAnswers,
  type AnswerErrors,
  type MyPreVisitReport,
  type PreVisitAnswers,
} from '@/patient/api/pre-visit-report';
import { BnInput } from '@/patient/components/bn-input';
import { ChoiceRow } from '@/patient/components/choice-row';
import { ScreenHeader } from '@/patient/components/lesions/screen-header';
import { InfoRows, yesNo } from '@/patient/components/records/info-rows';
import { ChipGrid } from '@/patient/components/score-choice';
import { useLoad } from '@/patient/logic/use-load';
import { ApiError } from '@/shared/api/client';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { Checkbox } from '@/shared/components/ui/checkbox';
import { showAlert } from '@/shared/components/ui/dialog';
import {
  labelOf,
  MEDICATION_ADHERENCE_LABEL,
  NON_ADHERENCE_REASON_LABEL,
  TREATMENT_RESPONSE_LABEL,
  type MedicationAdherence,
  type NonAdherenceReason,
  type TreatmentResponse,
} from '@/shared/constants/pre-visit-report';
import { Colors } from '@/shared/constants/theme';

const LOCKED_NOTE = 'Bác sĩ đã mở phiên tái khám nên không sửa được nữa.';
const NOT_ALLOWED_NOTE = 'Chưa gửi được: phiên khám chưa hẹn tái khám hoặc hồ sơ đã đóng.';

const ADHERENCE_OPTIONS = Object.entries(MEDICATION_ADHERENCE_LABEL) as [MedicationAdherence, string][];
const REASON_OPTIONS = Object.entries(NON_ADHERENCE_REASON_LABEL) as [NonAdherenceReason, string][];
const RESPONSE_OPTIONS = Object.entries(TREATMENT_RESPONSE_LABEL) as [TreatmentResponse, string][];
const YES_NO_OPTIONS = [
  { value: 'yes', label: 'Có' },
  { value: 'no', label: 'Không' },
] as const;

function Question({ title, error, children }: { title: string; error?: string; children: ReactNode }) {
  return (
    <View style={styles.question}>
      <ThemedText accessibilityRole="header" style={styles.questionTitle}>
        {title}
      </ThemedText>
      {children}
      {error ? (
        <ThemedText themeColor="error" style={styles.error}>
          {error}
        </ThemedText>
      ) : null}
    </View>
  );
}

function Note({ children }: { children: string }) {
  return (
    <ThemedText themeColor="inkTertiary" style={styles.note}>
      {children}
    </ThemedText>
  );
}

/** What the patient sent, read only (locked, or to read back before a change). */
function ReportView({ answers }: { answers: PreVisitAnswers }) {
  const reasons = asksReasons(answers.adherence)
    ? answers.reasons
        .map((reason) => (reason === 'khac' && answers.otherReason ? `${labelOf(NON_ADHERENCE_REASON_LABEL, reason)}: ${answers.otherReason}` : labelOf(NON_ADHERENCE_REASON_LABEL, reason)))
        .join(', ')
    : null;
  return (
    <InfoRows
      rows={[
        { label: 'Dùng thuốc', value: labelOf(MEDICATION_ADHERENCE_LABEL, answers.adherence) },
        { label: 'Lý do', value: reasons },
        { label: 'Tác dụng phụ', value: yesNo(answers.hasSideEffects) },
        { label: 'Mô tả tác dụng phụ', value: answers.hasSideEffects ? answers.sideEffects : null },
        { label: 'Đáp ứng điều trị', value: labelOf(TREATMENT_RESPONSE_LABEL, answers.response) },
        { label: 'Câu hỏi cho bác sĩ', value: answers.question },
      ]}
    />
  );
}

type FormProps = {
  examId: string;
  initial: MyPreVisitReport;
  /** The report became read-only (locked by the doctor while the patient was writing). */
  onLocked: (report: MyPreVisitReport) => void;
};

function ReportForm({ examId, initial, onLocked }: FormProps) {
  const router = useRouter();
  const [answers, setAnswers] = useState<PreVisitAnswers>(initial.kind === 'sent' ? initial.answers : EMPTY_ANSWERS);
  const [errors, setErrors] = useState<AnswerErrors>({});
  const [saving, setSaving] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const sent = initial.kind === 'sent';

  const change = (patch: Partial<PreVisitAnswers>) => {
    setAnswers((current) => ({ ...current, ...patch }));
    setErrors({});
  };

  const toggleReason = (reason: NonAdherenceReason, checked: boolean) =>
    change({ reasons: checked ? [...answers.reasons, reason] : answers.reasons.filter((item) => item !== reason) });

  const submit = async () => {
    const found = validateAnswers(answers);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      return;
    }
    setSaving(true);
    setBlocked(false);
    try {
      const result = await saveMyPreVisitReport(examId, answers);
      if (result.outcome === 'saved') {
        showAlert(sent ? 'Đã cập nhật báo cáo' : 'Đã gửi báo cáo', 'Bác sĩ sẽ xem báo cáo trước buổi tái khám.', [
          { text: 'Xong', onPress: () => router.back() },
        ]);
      } else if (result.outcome === 'locked') {
        showAlert('Không sửa được nữa', LOCKED_NOTE);
        onLocked(result.report);
      } else {
        setBlocked(true);
      }
    } catch (error) {
      showAlert('Chưa gửi được báo cáo', error instanceof ApiError || error instanceof Error ? error.message : 'Hãy thử lại sau.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      {sent && initial.sentAt ? <Note>{`Bạn đã gửi lúc ${formatMoment(initial.sentAt)}. Sửa rồi gửi lại nếu cần.`}</Note> : null}

      <Question title="Bạn đã dùng thuốc thế nào?" error={errors.adherence}>
        {ADHERENCE_OPTIONS.map(([value, label]) => (
          <ChoiceRow
            key={value}
            label={label}
            selected={answers.adherence === value}
            onPress={() => change({ adherence: value, ...(asksReasons(value) ? {} : { reasons: [], otherReason: '' }) })}
          />
        ))}
      </Question>

      {asksReasons(answers.adherence) ? (
        <Question title="Vì sao? (chọn một hoặc nhiều)" error={errors.reasons}>
          {REASON_OPTIONS.map(([value, label]) => (
            <Checkbox key={value} label={label} checked={answers.reasons.includes(value)} onChange={(checked) => toggleReason(value, checked)} />
          ))}
          {answers.reasons.includes('khac') ? (
            <>
              <BnInput
                label="Lý do khác"
                value={answers.otherReason}
                onChangeText={(otherReason) => change({ otherReason })}
                status={errors.otherReason ? 'error' : undefined}
              />
              {errors.otherReason ? (
                <ThemedText themeColor="error" style={styles.error}>
                  {errors.otherReason}
                </ThemedText>
              ) : null}
            </>
          ) : null}
        </Question>
      ) : null}

      <Question title="Bạn có gặp tác dụng phụ của thuốc không?" error={errors.hasSideEffects ?? errors.sideEffects}>
        <ChipGrid
          accessibilityLabel="Có tác dụng phụ không"
          options={YES_NO_OPTIONS}
          value={answers.hasSideEffects == null ? undefined : answers.hasSideEffects ? 'yes' : 'no'}
          onChange={(value) => change({ hasSideEffects: value === 'yes', ...(value === 'yes' ? {} : { sideEffects: '' }) })}
        />
        {answers.hasSideEffects ? (
          <BnInput
            label="Mô tả tác dụng phụ"
            value={answers.sideEffects}
            onChangeText={(sideEffects) => change({ sideEffects })}
            multiline
            maxLength={SIDE_EFFECTS_MAX}
            status={errors.sideEffects ? 'error' : undefined}
          />
        ) : null}
      </Question>

      <Question title="Sau đợt điều trị, bạn thấy thế nào?" error={errors.response}>
        {RESPONSE_OPTIONS.map(([value, label]) => (
          <ChoiceRow key={value} label={label} selected={answers.response === value} onPress={() => change({ response: value })} />
        ))}
      </Question>

      <Question title="Câu hỏi cho bác sĩ (không bắt buộc)" error={errors.question}>
        <BnInput
          label="Câu hỏi"
          value={answers.question}
          onChangeText={(question) => change({ question })}
          multiline
          maxLength={QUESTION_MAX}
          placeholder="Điều bạn muốn hỏi ở buổi tái khám"
        />
      </Question>

      {blocked ? (
        <ThemedText themeColor="error" style={styles.error}>
          {NOT_ALLOWED_NOTE}
        </ThemedText>
      ) : null}

      <Button label={sent ? 'Cập nhật báo cáo' : 'Gửi báo cáo'} loading={saving} onPress={submit} />
    </>
  );
}

/**
 * Task 7.4: the patient's report before a chronic (MAN) follow-up, on the exam that set the follow-up date. Opens from the
 * card of P13. Empty form when nothing was sent, filled in when it was, read only once the doctor has opened the next exam.
 */
export default function PreVisitReportScreen() {
  const { examId = '' } = useLocalSearchParams<{ id: string; examId: string }>();
  const load = useCallback(() => getMyPreVisitReport(examId), [examId]);
  const { state, reload } = useLoad(load);
  // A save that came back locked replaces what was loaded.
  const [lockedReport, setLockedReport] = useState<MyPreVisitReport | null>(null);
  const report = lockedReport ?? (state.kind === 'ready' ? state.data : undefined);
  const locked = report?.kind === 'sent' && report.locked;
  const followUp = report?.kind === 'sent' ? formatDay(report.followUpDate) : '';

  return (
    <AuthBackground>
      <ScreenHeader title="Báo cáo trước tái khám" />
      {/* Expo docs (keyboard-handling): on Android the app is edge-to-edge, so set `behavior` on both platforms. */}
      <KeyboardAvoidingView behavior="padding" style={styles.flex}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Note>
            {followUp
              ? `Trả lời trước buổi tái khám ngày ${followUp} để bác sĩ biết đợt điều trị vừa rồi của bạn.`
              : 'Trả lời trước buổi tái khám để bác sĩ biết đợt điều trị vừa rồi của bạn.'}
          </Note>
          {state.kind === 'loading' && !lockedReport ? (
            <ActivityIndicator color={Colors.primary} size="large" accessibilityLabel="Đang tải báo cáo" />
          ) : null}
          {state.kind === 'error' && !lockedReport ? <LoadError title="Không tải được báo cáo" error={state.error} onRetry={reload} /> : null}
          {report && locked && report.kind === 'sent' ? (
            <PartCard title="Báo cáo đã gửi" icon="LockOutlined" tone="warning">
              <Note>{LOCKED_NOTE}</Note>
              <ReportView answers={report.answers} />
            </PartCard>
          ) : null}
          {report && !locked ? <ReportForm key={examId} examId={examId} initial={report} onLocked={setLockedReport} /> : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    gap: 20,
    paddingHorizontal: 20,
    paddingTop: 4,
    paddingBottom: 32,
  },
  question: {
    gap: 10,
  },
  questionTitle: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: 600,
  },
  note: {
    fontSize: 14,
    lineHeight: 22,
  },
  error: {
    fontSize: 13,
    lineHeight: 18,
  },
});
