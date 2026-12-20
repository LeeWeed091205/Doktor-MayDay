import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import {
  createMedicalRecord,
  PATIENT_HAS_ACTIVE_RECORD,
  RECORD_TYPES,
  RECORD_TYPE_LABEL,
  suggestRecordType,
  type RecordType,
} from '@/doctor/api/medical-records';
import { searchPatients, type PatientSummary } from '@/doctor/api/patients';
import { listRecordTemplates, type RecordTemplateSummary } from '@/doctor/api/profile';
import { createFormRecord } from '@/doctor/api/record-forms';
import { RecordTypeTag } from '@/shared/components/flat-records/record-tags';
import { PatientHeader } from '@/doctor/components/patients/patient-header';
import { ChoiceGroup } from '@/doctor/components/records/choice-group';
import { FieldRow } from '@/doctor/components/records/field-row';
import { Routes } from '@/routes';
import { ApiError, getApiBaseUrl, isApiError } from '@/shared/api/client';
import { ResponseCode } from '@/shared/api/response-codes';
import type { ResetNotice } from '@/shared/auth/reset-error';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AuthNoticeCard } from '@/shared/components/auth/auth-notice-card';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { TextField } from '@/shared/components/ui/text-field';

/** The choice "no template" of the form picker. */
const NO_TEMPLATE = '';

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
 * Without a `patientId` in the URL the doctor looks the patient up (name, phone number or code) through the backend's patient
 * search; the mock has no such search, so there the doctor still types the id.
 */
export default function NewMedicalRecordScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ patientId?: string; name?: string }>();
  const [patientId, setPatientId] = useState(params.patientId ?? '');
  const [patientQuery, setPatientQuery] = useState('');
  const [patientResults, setPatientResults] = useState<PatientSummary[]>([]);
  const [chosenPatient, setChosenPatient] = useState<PatientSummary | undefined>();
  const [patientSearchError, setPatientSearchError] = useState(false);
  const searchEnabled = Boolean(getApiBaseUrl());
  const [onset, setOnset] = useState('');
  const [picked, setPicked] = useState<RecordType | undefined>();
  const [referral, setReferral] = useState('');
  const [initial, setInitial] = useState('');
  const [creating, setCreating] = useState(false);
  // Form templates the doctor may base the record on (GET /templates/all); none is the plain record of D1.
  const [templates, setTemplates] = useState<RecordTemplateSummary[]>([]);
  const [templateId, setTemplateId] = useState(NO_TEMPLATE);
  useEffect(() => {
    if (!searchEnabled) {
      return;
    }
    let active = true;
    listRecordTemplates()
      .then((list) => active && setTemplates(list.filter((template) => template.status === 'published')))
      // The picker is optional: without the list the record is created the plain way.
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [searchEnabled]);
  const [notice, setNotice] = useState<ResetNotice | undefined>();

  // Debounced patient search: the backend wants a keyword, and each keystroke would otherwise be a request.
  const keyword = patientQuery.trim();
  const searching = searchEnabled && !params.patientId && !chosenPatient && keyword.length >= 2;
  useEffect(() => {
    if (!searching) {
      return;
    }
    let active = true;
    const timer = setTimeout(() => {
      searchPatients(keyword, /^[\d\s]+$/.test(keyword) ? 'phone' : 'name')
        .then((result) => {
          if (active) {
            setPatientResults(result.items.slice(0, 6));
            setPatientSearchError(false);
          }
        })
        .catch(() => active && setPatientSearchError(true));
    }, 300);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [searching, keyword]);

  function choosePatient(patient: PatientSummary) {
    setChosenPatient(patient);
    setPatientId(patient.id);
  }

  function clearPatient() {
    setChosenPatient(undefined);
    setPatientId('');
  }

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
      const id = templateId
        ? await createFormRecord({ patientId: patientId.trim(), type, templateId })
        : await createMedicalRecord({
            patientId: patientId.trim(),
            type,
            onsetWeeks: weeks ?? undefined,
            referralDiagnosis: referral.trim() || undefined,
            initialClinicDiagnosis: initial.trim() || undefined,
          });
      router.replace(Routes.doctor.medicalRecord(id, params.name));
    } catch (error) {
      if (error instanceof ApiError && error.errorKey === PATIENT_HAS_ACTIVE_RECORD) {
        setNotice({
          title: 'Bệnh nhân đã có hồ sơ đang mở',
          message: 'Bệnh nhân này đang có hồ sơ chưa hoàn tất. Hoàn tất hoặc huỷ hồ sơ đó trước khi tạo hồ sơ mới.',
        });
      } else if (isApiError(error, ResponseCode.CONFLICT)) {
        // With a template (FORM_CREATE_RECORD) a conflict is either an open record or a template that was switched off or is
        // being edited, and the backend does not say which.
        setNotice({
          title: 'Không tạo được hồ sơ',
          message: 'Bệnh nhân đang có hồ sơ chưa hoàn tất, hoặc biểu mẫu vừa bị khoá. Kiểm tra hồ sơ của bệnh nhân, hoặc chọn biểu mẫu khác rồi thử lại.',
        });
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
        {patientKnown ? null : searchEnabled ? (
          chosenPatient ? (
            <FieldRow label="Bệnh nhân">
              <View style={styles.chosen}>
                <ThemedText style={styles.chosenName}>
                  {chosenPatient.name} · {chosenPatient.code}
                </ThemedText>
                <Pressable accessibilityRole="button" accessibilityLabel="Chọn bệnh nhân khác" onPress={clearPatient}>
                  <ThemedText themeColor="primary" style={styles.change}>
                    Đổi
                  </ThemedText>
                </Pressable>
              </View>
            </FieldRow>
          ) : (
            <>
              <TextField
                label="Bệnh nhân"
                placeholder="Tên, số điện thoại hoặc mã bệnh nhân"
                value={patientQuery}
                onChangeText={setPatientQuery}
                error={searching && patientSearchError ? 'Không tìm được bệnh nhân. Kiểm tra kết nối rồi thử lại.' : undefined}
              />
              {(searching ? patientResults : []).map((patient) => (
                <Pressable
                  key={patient.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Chọn ${patient.name}`}
                  onPress={() => choosePatient(patient)}
                  style={styles.result}>
                  <ThemedText style={styles.chosenName}>{patient.name}</ThemedText>
                  <ThemedText themeColor="inkSecondary" style={styles.hint}>
                    {[patient.code, patient.birthYear ? `Sinh ${patient.birthYear}` : '', patient.phoneMasked ?? '']
                      .filter(Boolean)
                      .join(' · ')}
                  </ThemedText>
                </Pressable>
              ))}
              {searching && patientResults.length === 0 && !patientSearchError ? (
                <ThemedText themeColor="inkSecondary" style={styles.hint}>
                  Chưa thấy bệnh nhân nào khớp. Bệnh nhân mới do quản trị viên tạo tài khoản.
                </ThemedText>
              ) : null}
            </>
          )
        ) : (
          <TextField
            label="Mã bệnh nhân"
            placeholder="Ví dụ 2"
            value={patientId}
            onChangeText={setPatientId}
            keyboardType="number-pad"
            hint='Nhập mã bệnh nhân (số sau "Mã BN" trên thẻ hồ sơ).'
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

        {templates.length > 0 ? (
          <FieldRow label="Biểu mẫu">
            <ChoiceGroup
              layout="list"
              accessibilityLabel="Biểu mẫu của hồ sơ"
              options={[
                { value: NO_TEMPLATE, label: 'Không dùng biểu mẫu' },
                ...templates.map((template) => ({
                  value: template.id,
                  label: template.version ? `${template.name} (${template.version})` : template.name,
                })),
              ]}
              value={templateId}
              onChange={setTemplateId}
            />
            {templateId ? (
              <ThemedText themeColor="inkSecondary" style={styles.hint}>
                Chẩn đoán và thời gian khởi phát sẽ điền trong tab “Biểu mẫu” của hồ sơ.
              </ThemedText>
            ) : null}
          </FieldRow>
        ) : null}

        {templateId ? null : (
          <>
            <TextField label="Chẩn đoán tuyến trước" value={referral} onChangeText={setReferral} multiline />
            <TextField label="Chẩn đoán ban đầu tại phòng khám" value={initial} onChangeText={setInitial} multiline />
          </>
        )}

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
  chosen: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  chosenName: {
    flexShrink: 1,
    fontSize: 15,
    lineHeight: 22,
  },
  change: {
    fontSize: 14,
    lineHeight: 20,
  },
  result: {
    gap: 2,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.04)',
  },
});
