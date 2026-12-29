import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';

import { listMyClinics, type ClinicOption } from '@/doctor/api/catalogs';
import { EXAM_STATUS_LABEL, getExam, updateExam, type ExamChange, type ExamDetail } from '@/doctor/api/exams';
import { recordCode, RECORD_TYPE_LABEL } from '@/doctor/api/medical-records';
import { formatDay, isFutureDay, parseDayInput } from '@/doctor/components/medical-record/dates';
import { ExamParts } from '@/doctor/components/medical-record/exam-parts';
import { ExamSheet } from '@/doctor/components/medical-record/exam-sheet';
import { LoadError } from '@/doctor/components/medical-record/load-error';
import { PreVisitReportCard } from '@/doctor/components/medical-record/pre-visit-report-card';
import { examTitle } from '@/doctor/components/medical-record/tabs/exams-tab';
import { PatientHeader } from '@/doctor/components/patients/patient-header';
import { ChoiceGroup } from '@/doctor/components/records/choice-group';
import { FieldRow } from '@/doctor/components/records/field-row';
import { ApiError } from '@/shared/api/client';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { showAlert } from '@/shared/components/ui/dialog';
import { TextField } from '@/shared/components/ui/text-field';
import { Colors } from '@/shared/constants/theme';

type YesNo = 'yes' | 'no';

const YES_NO = [
  { value: 'yes' as const, label: 'Có' },
  { value: 'no' as const, label: 'Không' },
];

type Draft = {
  clinicId: string;
  date: string;
  sessionType: string;
  serum: YesNo | undefined;
  fever: YesNo | undefined;
  temperature: string;
  followUp: string;
  summary: string;
  nextPlan: string;
  instructions: string;
};

type Errors = Partial<Record<'date' | 'temperature' | 'followUp', string>>;

function toYesNo(value: boolean | null): YesNo | undefined {
  return value == null ? undefined : value ? 'yes' : 'no';
}

function toDraft(exam: ExamDetail): Draft {
  return {
    clinicId: exam.clinicId,
    date: formatDay(exam.date),
    sessionType: exam.sessionType,
    serum: toYesNo(exam.serumCollected),
    fever: toYesNo(exam.hasFever),
    temperature: exam.temperature == null ? '' : String(exam.temperature),
    followUp: formatDay(exam.followUpDate),
    summary: exam.summary,
    nextPlan: exam.nextPlan,
    instructions: exam.instructions,
  };
}

/** Checks the draft and keeps the filled fields: a blank field is left out and keeps its value on the backend. */
function toChange(draft: Draft): { change: ExamChange; errors: Errors } {
  const errors: Errors = {};
  const change: ExamChange = {};
  const text = (value: string) => (value.trim() === '' ? undefined : value.trim());

  const date = draft.date.trim() === '' ? undefined : parseDayInput(draft.date);
  if (date === null) errors.date = 'Nhập ngày theo dạng 25/12/2026.';
  else if (date && isFutureDay(date)) errors.date = 'Ngày khám không được ở tương lai.';
  const followUp = draft.followUp.trim() === '' ? undefined : parseDayInput(draft.followUp);
  if (followUp === null) errors.followUp = 'Nhập ngày theo dạng 25/12/2026.';
  else if (followUp && date && followUp < date) errors.followUp = 'Ngày tái khám không được trước ngày khám.';

  const temperature = draft.temperature.trim() === '' ? undefined : Number(draft.temperature.replace(',', '.'));
  if (temperature !== undefined && (Number.isNaN(temperature) || temperature < 30 || temperature > 45)) {
    errors.temperature = 'Nhiệt độ từ 30 đến 45 °C.';
  } else if (draft.fever === 'yes' && temperature === undefined) {
    errors.temperature = 'Có sốt thì nhập nhiệt độ.';
  }

  change.clinicId = draft.clinicId || undefined;
  change.date = date ?? undefined;
  change.sessionType = text(draft.sessionType);
  change.serumCollected = draft.serum === undefined ? undefined : draft.serum === 'yes';
  change.hasFever = draft.fever === undefined ? undefined : draft.fever === 'yes';
  change.temperature = draft.fever === 'no' ? undefined : temperature;
  change.followUpDate = followUp ?? undefined;
  change.summary = text(draft.summary);
  change.nextPlan = text(draft.nextPlan);
  change.instructions = text(draft.instructions);
  return { change, errors };
}

type ExamFormProps = {
  exam: ExamDetail;
  clinics: ClinicOption[];
  onSaved: (exam: ExamDetail) => void;
};

/**
 * The general fields of the exam (D6): clinic, day, kind, sốt, huyết thanh, tái khám, tóm tắt, kế hoạch, dặn dò. While the
 * exam is not completed, "Hoàn tất phiên khám" saves them and closes the exam (`status` of MEDICAL_RECORDS_UPDATE_EXAM).
 */
function ExamForm({ exam, clinics, onSaved }: ExamFormProps) {
  const [draft, setDraft] = useState<Draft>(() => toDraft(exam));
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState<'save' | 'complete'>();
  const [message, setMessage] = useState<{ tone: 'error' | 'success'; text: string }>();

  function set<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
    setMessage(undefined);
  }

  async function save(action: 'save' | 'complete') {
    const result = toChange(draft);
    setErrors(result.errors);
    if (Object.values(result.errors).some(Boolean) || saving) return;

    setSaving(action);
    setMessage(undefined);
    try {
      const saved = await updateExam(exam.id, action === 'complete' ? { ...result.change, status: 'completed' } : result.change);
      setDraft(toDraft(saved));
      onSaved(saved);
      if (action === 'save') {
        setMessage({ tone: 'success', text: 'Đã lưu phiên khám.' });
      } else if (saved.status === 'completed') {
        setMessage({ tone: 'success', text: 'Đã hoàn tất phiên khám.' });
      } else {
        // A backend without `status` ignores it: the fields are saved, the exam is not completed.
        setMessage({ tone: 'error', text: 'Đã lưu các ô, nhưng máy chủ chưa ghi nhận trạng thái hoàn tất.' });
      }
    } catch (error) {
      setMessage({ tone: 'error', text: error instanceof ApiError ? error.message : 'Không lưu được. Thử lại.' });
    } finally {
      setSaving(undefined);
    }
  }

  function confirmComplete() {
    // Only a chronic (MAN) exam that is completed and has a follow-up date takes the patient's pre-visit report.
    const noFollowUp = exam.recordType === 'MAN' && draft.followUp.trim() === '';
    showAlert(
      'Hoàn tất phiên khám?',
      `Các ô đang nhập được lưu và phiên khám chuyển sang "${EXAM_STATUS_LABEL.completed}".${
        noFollowUp ? ' Chưa có ngày tái khám nên bệnh nhân sẽ không gửi được báo cáo trước tái khám.' : ''
      }`,
      [
        { text: 'Huỷ', style: 'cancel' },
        { text: 'Hoàn tất', onPress: () => save('complete') },
      ],
    );
  }

  // The exam's own clinic stays choosable even when it is not in the doctor's branch.
  const clinicOptions = clinics.some((clinic) => clinic.id === exam.clinicId) || !exam.clinicId
    ? clinics
    : [{ id: exam.clinicId, name: exam.clinicName || `Phòng khám ${exam.clinicId}` }, ...clinics];

  return (
    <View style={styles.form}>
      {clinicOptions.length > 0 ? (
        <FieldRow label="Phòng khám">
          <ChoiceGroup
            accessibilityLabel="Phòng khám"
            options={clinicOptions.map((clinic) => ({ value: clinic.id, label: clinic.name }))}
            value={draft.clinicId || undefined}
            onChange={(value) => set('clinicId', value)}
            layout="list"
          />
        </FieldRow>
      ) : null}
      <TextField label="Ngày khám" placeholder="25/12/2026" value={draft.date} onChangeText={(value) => set('date', value)} error={errors.date} />
      <TextField
        label="Loại phiên khám"
        placeholder="Ví dụ: Khám lần đầu, Tái khám"
        value={draft.sessionType}
        onChangeText={(value) => set('sessionType', value)}
      />
      <FieldRow label="Sốt">
        <ChoiceGroup accessibilityLabel="Sốt" options={YES_NO} value={draft.fever} onChange={(value) => set('fever', value)} />
      </FieldRow>
      {draft.fever === 'yes' ? (
        <TextField
          label="Nhiệt độ (°C)"
          placeholder="38.5"
          keyboardType="decimal-pad"
          value={draft.temperature}
          onChangeText={(value) => set('temperature', value)}
          error={errors.temperature}
        />
      ) : null}
      <FieldRow label="Lấy mẫu huyết thanh">
        <ChoiceGroup
          accessibilityLabel="Lấy mẫu huyết thanh"
          options={YES_NO}
          value={draft.serum}
          onChange={(value) => set('serum', value)}
        />
      </FieldRow>
      <TextField
        label="Ngày tái khám"
        placeholder="25/12/2026"
        value={draft.followUp}
        onChangeText={(value) => set('followUp', value)}
        error={errors.followUp}
      />
      <TextField label="Tóm tắt lần khám" value={draft.summary} onChangeText={(value) => set('summary', value)} multiline />
      <TextField label="Kế hoạch lần khám sau" value={draft.nextPlan} onChangeText={(value) => set('nextPlan', value)} multiline />
      <TextField label="Dặn dò bệnh nhân" value={draft.instructions} onChangeText={(value) => set('instructions', value)} multiline />

      <ThemedText themeColor="inkTertiary" style={styles.note}>
        Ô để trống thì giữ nguyên giá trị cũ: máy chủ chưa cho xoá một trường đã nhập.
      </ThemedText>
      {message ? (
        <ThemedText themeColor={message.tone === 'error' ? 'error' : 'success'} accessibilityLiveRegion="polite" style={styles.note}>
          {message.text}
        </ThemedText>
      ) : null}
      <Button label="Lưu phiên khám" shape="pill" loading={saving === 'save'} disabled={saving !== undefined} onPress={() => save('save')} />
      {exam.status !== 'completed' ? (
        <Button
          label="Hoàn tất phiên khám"
          variant="secondary"
          shape="pill"
          loading={saving === 'complete'}
          disabled={saving !== undefined}
          onPress={confirmComplete}
        />
      ) : null}
    </View>
  );
}

type LoadState =
  | { kind: 'loading' }
  | { kind: 'error'; error: unknown }
  /** `loadId` changes on every load, so the form starts again from what the backend has. */
  | { kind: 'ready'; exam: ExamDetail; clinics: ClinicOption[]; loadId: number };

async function loadExam(examId: string): Promise<{ exam: ExamDetail; clinics: ClinicOption[] }> {
  // The clinics only fill the picker: without them the exam still opens.
  const [exam, clinics] = await Promise.all([getExam(examId), listMyClinics().catch(() => [])]);
  return { exam, clinics };
}

/**
 * D6 "Tổng quan phiên khám" (task 3.5): who examined where and when, then the general fields of the exam with one save,
 * then the rows to its parts D6a–D6g.
 */
export default function ExamScreen() {
  const { id = '', examId = '' } = useLocalSearchParams<{ id: string; examId: string }>();
  const [state, setState] = useState<LoadState>({ kind: 'loading' });
  const firstFocus = useRef(true);
  const loads = useRef(0);

  const load = useCallback(() => {
    let active = true;
    loadExam(examId)
      .then(({ exam, clinics }) => active && setState({ kind: 'ready', exam, clinics, loadId: ++loads.current }))
      .catch((error: unknown) => active && setState({ kind: 'error', error }));
    return () => {
      active = false;
    };
  }, [examId]);

  useEffect(() => load(), [load]);

  // Back from a part (D6a–D6g): the exam's clinical findings may have changed.
  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) {
        firstFocus.current = false;
        return;
      }
      load();
    }, [load]),
  );

  const exam = state.kind === 'ready' ? state.exam : undefined;
  const subtitle = [recordCode(id), exam?.recordType ? RECORD_TYPE_LABEL[exam.recordType] : undefined].filter(Boolean).join(' · ');

  return (
    <AuthBackground>
      <PatientHeader title={exam ? examTitle(exam) : 'Phiên khám'} subtitle={subtitle} />
      <ExamSheet>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            {state.kind === 'loading' ? (
              <ActivityIndicator color={Colors.primary} size="large" accessibilityLabel="Đang tải phiên khám" />
            ) : null}
            {state.kind === 'error' ? (
              <LoadError
                title="Không tải được phiên khám"
                error={state.error}
                onRetry={() => {
                  setState({ kind: 'loading' });
                  load();
                }}
              />
            ) : null}
            {state.kind === 'ready' ? (
              <>
                <View style={styles.card}>
                  <View style={styles.cardRow}>
                    <View style={[styles.cardTile, styles.cardTileDoctor]}>
                      <AntIcon name="UserOutlined" size={16} color={Colors.primary} />
                    </View>
                    <View style={styles.cardText}>
                      <ThemedText themeColor="inkTertiary" style={styles.cardLabel}>
                        Bác sĩ
                      </ThemedText>
                      <ThemedText style={styles.cardValue}>{state.exam.doctorName || '—'}</ThemedText>
                    </View>
                  </View>
                  <View style={styles.cardRow}>
                    <View style={[styles.cardTile, styles.cardTileClinic]}>
                      <AntIcon name="HomeOutlined" size={16} color={Colors.tagCyanText} />
                    </View>
                    <View style={styles.cardText}>
                      <ThemedText themeColor="inkTertiary" style={styles.cardLabel}>
                        Phòng khám
                      </ThemedText>
                      <ThemedText style={styles.cardValue}>{state.exam.clinicName || '—'}</ThemedText>
                    </View>
                  </View>
                  {state.exam.status ? (
                    <View style={styles.cardRow}>
                      <View style={[styles.cardTile, styles.cardTileDoctor]}>
                        <AntIcon name="CheckCircleOutlined" size={16} color={Colors.primary} />
                      </View>
                      <View style={styles.cardText}>
                        <ThemedText themeColor="inkTertiary" style={styles.cardLabel}>
                          Trạng thái
                        </ThemedText>
                        <ThemedText style={styles.cardValue}>{EXAM_STATUS_LABEL[state.exam.status]}</ThemedText>
                      </View>
                    </View>
                  ) : null}
                </View>
                <PreVisitReportCard exam={state.exam} />
                <ExamParts recordId={id} examId={examId} />
                <ExamForm
                  // A reload (back from a part) starts the form again; a save keeps it and its message.
                  key={state.loadId}
                  exam={state.exam}
                  clinics={state.clinics}
                  onSaved={(saved) => setState((prev) => (prev.kind === 'ready' ? { ...prev, exam: saved } : prev))}
                />
              </>
            ) : null}
          </ScrollView>
        </KeyboardAvoidingView>
      </ExamSheet>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    gap: 20,
    padding: 20,
    paddingBottom: 32,
  },
  card: {
    gap: 12,
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 2,
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  cardTile: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
  },
  cardTileDoctor: {
    backgroundColor: Colors.primarySoft,
  },
  cardTileClinic: {
    backgroundColor: Colors.tagCyanBg,
  },
  cardText: {
    flex: 1,
    gap: 1,
  },
  cardLabel: {
    fontSize: 12,
    lineHeight: 18,
  },
  cardValue: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 700,
  },
  form: {
    gap: 16,
  },
  note: {
    fontSize: 14,
    lineHeight: 22,
  },
});
