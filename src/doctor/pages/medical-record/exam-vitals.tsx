import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { addVitalSigns, listVitalSigns, type NewVitalSigns, type VitalSigns } from '@/doctor/api/exam-findings';
import { formatMoment, isFutureMoment, parseMomentInput } from '@/doctor/components/medical-record/dates';
import { ExamPartFrame } from '@/doctor/components/medical-record/exam-part-frame';
import { LoadError } from '@/doctor/components/medical-record/load-error';
import { PartCard } from '@/doctor/components/medical-record/part-card';
import { ApiError } from '@/shared/api/client';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { TextField } from '@/shared/components/ui/text-field';
import { Colors } from '@/shared/constants/theme';

type Draft = Record<
  'measuredAt' | 'consciousness' | 'temperature' | 'heartRate' | 'systolic' | 'diastolic' | 'respiratoryRate' | 'spo2',
  string
>;
type Errors = Partial<Record<keyof Draft, string>>;

function nowInput(): string {
  return formatMoment(new Date().toISOString());
}

const EMPTY: Omit<Draft, 'measuredAt'> = {
  consciousness: '',
  temperature: '',
  heartRate: '',
  systolic: '',
  diastolic: '',
  respiratoryRate: '',
  spo2: '',
};

// Ranges a person can have, to catch a typo before the backend (which only checks "positive", SpO2 0–100 and
// diastolic below systolic).
const RANGES: Record<Exclude<keyof Draft, 'measuredAt' | 'consciousness'>, { min: number; max: number; integer: boolean }> = {
  temperature: { min: 30, max: 45, integer: false },
  heartRate: { min: 1, max: 300, integer: true },
  systolic: { min: 1, max: 300, integer: true },
  diastolic: { min: 1, max: 250, integer: true },
  respiratoryRate: { min: 1, max: 100, integer: true },
  spo2: { min: 0, max: 100, integer: false },
};

function toInput(draft: Draft): { input?: NewVitalSigns; errors: Errors } {
  const errors: Errors = {};
  const measuredAt = parseMomentInput(draft.measuredAt);
  if (!measuredAt) errors.measuredAt = 'Nhập theo dạng 25/12/2026 08:30.';
  else if (isFutureMoment(measuredAt)) errors.measuredAt = 'Thời điểm đo không được ở tương lai.';

  const numbers: Partial<Record<keyof typeof RANGES, number>> = {};
  for (const key of Object.keys(RANGES) as (keyof typeof RANGES)[]) {
    const raw = draft[key].trim().replace(',', '.');
    if (raw === '') continue;
    const value = Number(raw);
    const range = RANGES[key];
    if (!Number.isFinite(value) || value < range.min || value > range.max || (range.integer && !Number.isInteger(value))) {
      errors[key] = `Nhập ${range.integer ? 'số nguyên' : 'số'} từ ${range.min} đến ${range.max}.`;
    } else {
      numbers[key] = value;
    }
  }
  if (numbers.systolic !== undefined && numbers.diastolic !== undefined && numbers.diastolic >= numbers.systolic) {
    errors.diastolic = 'Huyết áp tâm trương phải nhỏ hơn tâm thu.';
  }
  const consciousness = draft.consciousness.trim();
  const filled = consciousness !== '' || Object.keys(numbers).length > 0;
  if (!filled && !errors.measuredAt) errors.consciousness = 'Nhập ít nhất một chỉ số.';

  if (Object.keys(errors).length > 0 || !measuredAt) return { errors };
  return { errors, input: { measuredAt, consciousness: consciousness || undefined, ...numbers } };
}

function VitalRow({ vitals }: { vitals: VitalSigns }) {
  const values = [
    vitals.temperature != null ? `Nhiệt độ ${vitals.temperature} °C` : undefined,
    vitals.heartRate != null ? `Mạch ${vitals.heartRate} l/p` : undefined,
    vitals.systolic != null || vitals.diastolic != null ? `HA ${vitals.systolic ?? '?'}/${vitals.diastolic ?? '?'} mmHg` : undefined,
    vitals.respiratoryRate != null ? `Nhịp thở ${vitals.respiratoryRate} l/p` : undefined,
    vitals.spo2 != null ? `SpO2 ${vitals.spo2}%` : undefined,
    vitals.consciousness ? `Tri giác: ${vitals.consciousness}` : undefined,
  ].filter(Boolean);

  return (
    <View style={styles.row}>
      <ThemedText style={styles.rowTitle}>{formatMoment(vitals.measuredAt) || 'Không rõ thời điểm'}</ThemedText>
      <ThemedText themeColor="inkSecondary" style={styles.rowMeta}>
        {values.join(' · ') || 'Không có chỉ số'}
      </ThemedText>
      {vitals.doctorName ? (
        <ThemedText themeColor="inkTertiary" style={styles.rowMeta}>
          BS. {vitals.doctorName}
        </ThemedText>
      ) : null}
    </View>
  );
}

type ListState = { kind: 'loading' } | { kind: 'ready'; list: VitalSigns[] } | { kind: 'error'; error: unknown };

function VitalSignsPart({ examId }: { examId: string }) {
  const [state, setState] = useState<ListState>({ kind: 'loading' });
  const [draft, setDraft] = useState<Draft>(() => ({ measuredAt: nowInput(), ...EMPTY }));
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ tone: 'error' | 'success'; text: string }>();

  const load = useCallback(() => {
    let active = true;
    listVitalSigns(examId)
      .then((list) => active && setState({ kind: 'ready', list }))
      .catch((error: unknown) => active && setState({ kind: 'error', error }));
    return () => {
      active = false;
    };
  }, [examId]);

  useEffect(() => load(), [load]);

  function set(key: keyof Draft, value: string) {
    setDraft((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
    setMessage(undefined);
  }

  async function save() {
    const result = toInput(draft);
    setErrors(result.errors);
    if (!result.input || saving) return;
    setSaving(true);
    try {
      await addVitalSigns(examId, result.input);
      setDraft({ measuredAt: nowInput(), ...EMPTY });
      setMessage({ tone: 'success', text: 'Đã thêm lần đo.' });
      load();
    } catch (error) {
      setMessage({ tone: 'error', text: error instanceof ApiError ? error.message : 'Không lưu được. Thử lại.' });
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PartCard
        title="Các lần đo"
        icon="DashboardOutlined"
        tone="cyan"
        meta={state.kind === 'ready' && state.list.length > 0 ? `${state.list.length} lần` : undefined}>
        {state.kind === 'loading' ? <ActivityIndicator color={Colors.primary} accessibilityLabel="Đang tải sinh tồn" /> : null}
        {state.kind === 'error' ? (
          <LoadError
            title="Không tải được sinh tồn"
            error={state.error}
            onRetry={() => {
              setState({ kind: 'loading' });
              load();
            }}
          />
        ) : null}
        {state.kind === 'ready' && state.list.length === 0 ? (
          <ThemedText themeColor="inkSecondary" style={styles.note}>
            Chưa có lần đo nào.
          </ThemedText>
        ) : null}
        {state.kind === 'ready' ? state.list.map((vitals) => <VitalRow key={vitals.id} vitals={vitals} />) : null}
      </PartCard>

      <PartCard title="Thêm lần đo" icon="PlusOutlined" tone="primary">
        <TextField
          label="Thời điểm đo"
          placeholder="25/12/2026 08:30"
          value={draft.measuredAt}
          onChangeText={(value) => set('measuredAt', value)}
          error={errors.measuredAt}
        />
        <TextField
          label="Tri giác"
          placeholder="Ví dụ: Tỉnh, tiếp xúc tốt"
          value={draft.consciousness}
          onChangeText={(value) => set('consciousness', value)}
          error={errors.consciousness}
        />
        <TextField
          label="Nhiệt độ (°C)"
          keyboardType="decimal-pad"
          value={draft.temperature}
          onChangeText={(value) => set('temperature', value)}
          error={errors.temperature}
        />
        <TextField
          label="Mạch (lần/phút)"
          keyboardType="number-pad"
          value={draft.heartRate}
          onChangeText={(value) => set('heartRate', value)}
          error={errors.heartRate}
        />
        <View style={styles.pair}>
          <View style={styles.half}>
            <TextField
              label="HA tâm thu"
              keyboardType="number-pad"
              value={draft.systolic}
              onChangeText={(value) => set('systolic', value)}
              error={errors.systolic}
            />
          </View>
          <View style={styles.half}>
            <TextField
              label="HA tâm trương"
              keyboardType="number-pad"
              value={draft.diastolic}
              onChangeText={(value) => set('diastolic', value)}
              error={errors.diastolic}
            />
          </View>
        </View>
        <TextField
          label="Nhịp thở (lần/phút)"
          keyboardType="number-pad"
          value={draft.respiratoryRate}
          onChangeText={(value) => set('respiratoryRate', value)}
          error={errors.respiratoryRate}
        />
        <TextField
          label="SpO2 (%)"
          keyboardType="decimal-pad"
          value={draft.spo2}
          onChangeText={(value) => set('spo2', value)}
          error={errors.spo2}
        />
        {message ? (
          <ThemedText themeColor={message.tone === 'error' ? 'error' : 'success'} accessibilityLiveRegion="polite" style={styles.note}>
            {message.text}
          </ThemedText>
        ) : null}
        <Button label="Thêm lần đo" shape="pill" loading={saving} disabled={saving} onPress={save} />
      </PartCard>
    </>
  );
}

/** D6b "Sinh tồn" (task 3.6): the measurements of the exam, newest first, and a form to add one. */
export default function ExamVitalsScreen() {
  return <ExamPartFrame title="Sinh tồn">{(_exam, { examId }) => <VitalSignsPart examId={examId} />}</ExamPartFrame>;
}

const styles = StyleSheet.create({
  note: {
    fontSize: 14,
    lineHeight: 22,
  },
  row: {
    gap: 4,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: Colors.primarySoft,
  },
  rowTitle: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  rowMeta: {
    fontSize: 13,
    lineHeight: 20,
  },
  pair: {
    flexDirection: 'row',
    gap: 12,
  },
  half: {
    flex: 1,
    minWidth: 0,
  },
});
