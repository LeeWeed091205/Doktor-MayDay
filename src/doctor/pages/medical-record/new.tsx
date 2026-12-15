import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import {
  createMedicalRecord,
  PATIENT_HAS_ACTIVE_RECORD,
  RECORD_TYPES,
  RECORD_TYPE_LABEL,
  suggestRecordType,
  type RecordType,
} from '@/doctor/api/medical-records';
import { RecordTypeTag } from '@/doctor/components/medical-record/record-tags';
import { PatientHeader } from '@/doctor/components/patients/patient-header';
import { ChoiceGroup } from '@/doctor/components/records/choice-group';
import { FieldRow } from '@/doctor/components/records/field-row';
import { Routes } from '@/routes';
import { ApiError } from '@/shared/api/client';
import type { ResetNotice } from '@/shared/auth/reset-error';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AuthNoticeCard } from '@/shared/components/auth/auth-notice-card';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { TextField } from '@/shared/components/ui/text-field';

const TYPE_OPTIONS = RECORD_TYPES.map((value) => ({ value, label: RECORD_TYPE_LABEL[value] }));

/** Weeks typed by the doctor: "8" or "1,5". `undefined` for an empty box, `null` for text that is not a number. */
function parseWeeks(text: string): number | undefined | null {
  if (!text.trim()) return undefined;
  const weeks = Number(text.trim().replace(',', '.'));
  return Number.isFinite(weeks) && weeks >= 0 ? weeks : null;
}

/** What the doctor reads when the backend refuses the new record: its own Vietnamese reason, not a generic "try later". */
function noticeOf(error: unknown, patientId: string): ResetNotice {
  const title = 'Không tạo được hồ sơ';
  if (!(error instanceof ApiError)) return { title, message: 'Đã có lỗi. Thử lại sau ít phút.' };
  if (error.status === undefined) return { title, message: 'Không có kết nối. Kiểm tra mạng và thử lại.' };
  if (error.errorKey === 'USER_ACCOUNT_NOT_FOUND') {
    return {
      title: 'Không tìm thấy bệnh nhân',
      message: `Không có bệnh nhân mã ${patientId}. Nhập mã bệnh nhân (số sau "Mã BN" trên thẻ hồ sơ), không phải mã hồ sơ HS-.`,
    };
  }
  return { title, message: error.message };
}

/**
 * D2 "Tạo hồ sơ": the patient, how long the illness has lasted, and the two diagnoses. The system proposes the type of the
 * record from the onset (under 6 weeks acute, otherwise chronic) and the doctor confirms or changes it.
 *
 * The backend has no patient search for a doctor (BE-3), so without a `patientId` in the URL the doctor types the id.
 */
export default function NewMedicalRecordScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ patientId?: string; name?: string }>();
  const [patientId, setPatientId] = useState(params.patientId ?? '');
  const [onset, setOnset] = useState('');
  const [picked, setPicked] = useState<RecordType | undefined>();
  const [referral, setReferral] = useState('');
  const [initial, setInitial] = useState('');
  const [creating, setCreating] = useState(false);
  const [notice, setNotice] = useState<ResetNotice | undefined>();

  const weeks = parseWeeks(onset);
  const suggested = typeof weeks === 'number' ? suggestRecordType(weeks) : undefined;
  const type = picked ?? suggested;
  const patientKnown = Boolean(params.patientId);
  const canCreate = /^\d+$/.test(patientId.trim()) && type !== undefined && weeks !== null && !creating;

  async function handleCreate() {
    if (!canCreate || type === undefined) return;
    setCreating(true);
    setNotice(undefined);
    try {
      const id = await createMedicalRecord({
        patientId: patientId.trim(),
        type,
        onsetWeeks: weeks ?? undefined,
        referralDiagnosis: referral.trim() || undefined,
        initialClinicDiagnosis: initial.trim() || undefined,
      });
      router.replace(Routes.doctor.medicalRecord(id, params.name));
    } catch (error) {
      if (error instanceof ApiError && error.errorKey === PATIENT_HAS_ACTIVE_RECORD) {
        setNotice({ title: 'Bệnh nhân đã có hồ sơ đang mở', message: error.message });
      } else {
        setNotice(noticeOf(error, patientId.trim()));
      }
    } finally {
      setCreating(false);
    }
  }

  return (
    <AuthBackground>
      <PatientHeader
        title="Hồ sơ mới"
        subtitle={patientKnown ? `${params.name ?? 'Bệnh nhân'} · Mã BN ${params.patientId}` : undefined}
      />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {patientKnown ? null : (
          <TextField
            label="Mã bệnh nhân"
            placeholder="Ví dụ 2"
            value={patientId}
            onChangeText={setPatientId}
            keyboardType="number-pad"
            hint='Máy chủ chưa có tìm bệnh nhân cho bác sĩ: nhập mã bệnh nhân (số sau "Mã BN" trên thẻ hồ sơ).'
          />
        )}
        <TextField
          label="Thời gian khởi phát (tuần)"
          placeholder="Ví dụ 8 hoặc 1,5"
          value={onset}
          onChangeText={setOnset}
          keyboardType="decimal-pad"
          error={weeks === null ? 'Nhập số tuần, ví dụ 8 hoặc 1,5.' : undefined}
        />

        <FieldRow label="Loại hồ sơ">
          {suggested ? (
            <View style={styles.suggestion}>
              <RecordTypeTag type={suggested} />
              <ThemedText themeColor="inkSecondary" style={styles.hint}>
                Hệ thống đề nghị theo thời gian khởi phát (dưới 6 tuần là cấp). Chọn lại nếu cần.
              </ThemedText>
            </View>
          ) : (
            <ThemedText themeColor="inkSecondary" style={styles.hint}>
              Nhập thời gian khởi phát để hệ thống đề nghị loại, hoặc chọn trực tiếp.
            </ThemedText>
          )}
          <ChoiceGroup accessibilityLabel="Loại hồ sơ" options={TYPE_OPTIONS} value={type} onChange={setPicked} />
        </FieldRow>

        <TextField label="Chẩn đoán tuyến trước" value={referral} onChangeText={setReferral} multiline />
        <TextField label="Chẩn đoán ban đầu tại phòng khám" value={initial} onChangeText={setInitial} multiline />

        {notice ? <AuthNoticeCard tone="error" icon="CloseCircleFilled" title={notice.title} message={notice.message} /> : null}
        <Button label="Tạo hồ sơ" shape="pill" loading={creating} disabled={!canCreate} onPress={() => void handleCreate()} />
      </ScrollView>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 16,
    padding: 24,
  },
  suggestion: {
    gap: 6,
    alignItems: 'flex-start',
  },
  hint: {
    fontSize: 13,
    lineHeight: 20,
  },
});
