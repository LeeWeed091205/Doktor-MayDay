import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from 'react-native';

import { listMyClinics, type ClinicOption } from '@/doctor/api/catalogs';
import { createExam } from '@/doctor/api/exams';
import { recordCode } from '@/doctor/api/medical-records';
import { formatDay, isFutureDay, parseDayInput } from '@/doctor/components/medical-record/dates';
import { ExamSheet } from '@/doctor/components/medical-record/exam-sheet';
import { LoadError } from '@/doctor/components/medical-record/load-error';
import { PartCard, PartHint } from '@/doctor/components/medical-record/part-card';
import { PatientHeader } from '@/doctor/components/patients/patient-header';
import { ChoiceGroup } from '@/doctor/components/records/choice-group';
import { Routes } from '@/routes';
import { ApiError } from '@/shared/api/client';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { TextField } from '@/shared/components/ui/text-field';
import { Colors } from '@/shared/constants/theme';

type ClinicsState = { kind: 'loading' } | { kind: 'ready'; clinics: ClinicOption[] } | { kind: 'error'; error: unknown };

function todayInput(): string {
  const now = new Date();
  const iso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  return formatDay(iso);
}

/**
 * D5 "Tạo phiên khám" (task 3.5): the clinic of the doctor's branch, the day and the kind of session. The backend numbers
 * the visit. The new exam (D6) opens in place of this screen.
 */
export default function NewExamScreen() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [clinics, setClinics] = useState<ClinicsState>({ kind: 'loading' });
  const [clinicId, setClinicId] = useState<string>();
  const [date, setDate] = useState(todayInput);
  const [sessionType, setSessionType] = useState('');
  const [errors, setErrors] = useState<{ clinic?: string; date?: string }>({});
  const [saveError, setSaveError] = useState<string>();
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    let active = true;
    listMyClinics()
      .then((list) => {
        if (!active) return;
        setClinics({ kind: 'ready', clinics: list });
        // One clinic: nothing to choose.
        if (list.length === 1) setClinicId(list[0].id);
      })
      .catch((error: unknown) => active && setClinics({ kind: 'error', error }));
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => load(), [load]);

  async function save() {
    const day = parseDayInput(date);
    const found = {
      clinic: clinicId ? undefined : 'Chọn phòng khám.',
      date: !day ? 'Nhập ngày theo dạng 25/12/2026.' : isFutureDay(day) ? 'Ngày khám không được ở tương lai.' : undefined,
    };
    setErrors(found);
    if (!clinicId || !day || saving) return;

    setSaving(true);
    setSaveError(undefined);
    try {
      const examId = await createExam({ recordId: id, clinicId, date: day, sessionType });
      router.replace(Routes.doctor.exam(id, examId));
    } catch (error) {
      setSaveError(error instanceof ApiError ? error.message : 'Không tạo được phiên khám. Thử lại.');
      setSaving(false);
    }
  }

  return (
    <AuthBackground>
      <PatientHeader title="Tạo phiên khám" subtitle={recordCode(id)} />
      <ExamSheet>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <PartHint>Phiên khám mới được đánh số tự động. Sau khi tạo, bạn nhập từng phần của phiên khám.</PartHint>
            <PartCard title="Phòng khám" icon="BankOutlined" tone="primary">
              {clinics.kind === 'loading' ? (
                <ActivityIndicator color={Colors.primary} accessibilityLabel="Đang tải phòng khám" />
              ) : null}
              {clinics.kind === 'error' ? (
                <LoadError
                  title="Không tải được phòng khám"
                  error={clinics.error}
                  onRetry={() => {
                    setClinics({ kind: 'loading' });
                    load();
                  }}
                />
              ) : null}
              {clinics.kind === 'ready' && clinics.clinics.length === 0 ? (
                <ThemedText themeColor="inkSecondary" style={styles.note}>
                  Chi nhánh của bạn chưa có phòng khám. Nhờ quản trị thêm ở mục &quot;Chi nhánh &amp; phòng khám&quot;.
                </ThemedText>
              ) : null}
              {clinics.kind === 'ready' && clinics.clinics.length > 0 ? (
                <ChoiceGroup
                  accessibilityLabel="Phòng khám"
                  options={clinics.clinics.map((clinic) => ({ value: clinic.id, label: clinic.name }))}
                  value={clinicId}
                  onChange={(value) => {
                    setClinicId(value);
                    setErrors((prev) => ({ ...prev, clinic: undefined }));
                  }}
                  layout="list"
                />
              ) : null}
              {errors.clinic ? (
                <ThemedText themeColor="error" style={styles.note}>
                  {errors.clinic}
                </ThemedText>
              ) : null}
            </PartCard>
            <PartCard title="Thời gian và loại khám" icon="CalendarOutlined" tone="cyan">
              <TextField
                label="Ngày khám"
                placeholder="25/12/2026"
                value={date}
                onChangeText={(value) => {
                  setDate(value);
                  setErrors((prev) => ({ ...prev, date: undefined }));
                }}
                error={errors.date}
              />
              <TextField
                label="Loại phiên khám (không bắt buộc)"
                placeholder="Ví dụ: Khám lần đầu, Tái khám"
                value={sessionType}
                onChangeText={setSessionType}
              />
            </PartCard>
            {saveError ? (
              <ThemedText themeColor="error" style={styles.note}>
                {saveError}
              </ThemedText>
            ) : null}
            <Button label="Tạo phiên khám" shape="pill" loading={saving} disabled={saving} onPress={save} />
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
    gap: 14,
    padding: 20,
    paddingBottom: 32,
  },
  note: {
    fontSize: 14,
    lineHeight: 22,
  },
});
