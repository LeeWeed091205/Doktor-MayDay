import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  FAMILY_HISTORIES,
  FAMILY_HISTORY_LABEL,
  RECORD_STATUSES,
  RECORD_STATUS_LABEL,
  TREATMENT_OUTCOMES,
  TREATMENT_OUTCOME_LABEL,
  type FamilyHistory,
  type GeneralInfoChange,
  type MedicalRecordDetail,
  type RecordStatus,
  type TreatmentOutcome,
} from '@/doctor/api/medical-records';
import { formatDay, formatMoment, isFutureDay, isFutureMoment, parseDayInput, parseMomentInput } from '@/doctor/components/medical-record/dates';
import { ChoiceGroup } from '@/doctor/components/records/choice-group';
import { FieldRow } from '@/doctor/components/records/field-row';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { TextField } from '@/shared/components/ui/text-field';

type YesNo = 'yes' | 'no';

type Draft = {
  referralDiagnosis: string;
  initialClinicDiagnosis: string;
  onsetWeeks: string;
  firstExaminationAt: string;
  outpatientStart: string;
  outpatientEnd: string;
  insuranceOutcome?: TreatmentOutcome;
  familyHistory?: FamilyHistory;
  familyHistoryDetails: string;
  treatedBefore?: YesNo;
  /** The status of the record: changed through its own call, not through the general fields (see `onSave`). */
  status?: RecordStatus;
};

type Errors = Partial<Record<keyof Draft, string>>;

function toDraft(record: MedicalRecordDetail): Draft {
  return {
    referralDiagnosis: record.referralDiagnosis,
    initialClinicDiagnosis: record.initialClinicDiagnosis,
    onsetWeeks: record.onsetWeeks === null ? '' : String(record.onsetWeeks),
    firstExaminationAt: formatMoment(record.firstExaminationAt),
    outpatientStart: formatDay(record.outpatientStart),
    outpatientEnd: formatDay(record.outpatientEnd),
    insuranceOutcome: record.insuranceOutcome ?? undefined,
    familyHistory: record.familyHistory ?? undefined,
    familyHistoryDetails: record.familyHistoryDetails,
    treatedBefore:
      record.treatedBeforeFirstVisit === null ? undefined : record.treatedBeforeFirstVisit ? 'yes' : 'no',
    status: record.status ?? undefined,
  };
}

/** Checks the draft and turns it into the change to send. Empty fields are left out: the backend cannot clear them. */
function toChange(draft: Draft): { change: GeneralInfoChange; errors: Errors } {
  const errors: Errors = {};
  const change: GeneralInfoChange = {};
  const text = (value: string) => value.trim() || undefined;

  change.referralDiagnosis = text(draft.referralDiagnosis);
  change.initialClinicDiagnosis = text(draft.initialClinicDiagnosis);

  if (draft.onsetWeeks.trim()) {
    const weeks = Number(draft.onsetWeeks.trim().replace(',', '.'));
    if (Number.isFinite(weeks) && weeks >= 0) change.onsetWeeks = weeks;
    else errors.onsetWeeks = 'Nhập số tuần, ví dụ 8 hoặc 1,5.';
  }
  if (draft.firstExaminationAt.trim()) {
    const moment = parseMomentInput(draft.firstExaminationAt);
    if (!moment) errors.firstExaminationAt = 'Nhập dạng 25/12/2026 hoặc 25/12/2026 08:30.';
    else if (isFutureMoment(moment)) errors.firstExaminationAt = 'Ngày khám đầu tiên không được ở tương lai.';
    else change.firstExaminationAt = moment;
  }
  if (draft.outpatientStart.trim()) {
    const day = parseDayInput(draft.outpatientStart);
    if (!day) errors.outpatientStart = 'Nhập dạng 25/12/2026.';
    else if (isFutureDay(day)) errors.outpatientStart = 'Ngày bắt đầu không được ở tương lai.';
    else change.outpatientStart = day;
  }
  if (draft.outpatientEnd.trim()) {
    const day = parseDayInput(draft.outpatientEnd);
    if (!day) errors.outpatientEnd = 'Nhập dạng 25/12/2026.';
    else if (isFutureDay(day)) errors.outpatientEnd = 'Ngày kết thúc không được ở tương lai.';
    else change.outpatientEnd = day;
  }
  if (change.outpatientStart && change.outpatientEnd && change.outpatientEnd < change.outpatientStart) {
    errors.outpatientEnd = 'Ngày kết thúc phải sau ngày bắt đầu.';
  }

  change.insuranceOutcome = draft.insuranceOutcome;
  change.familyHistory = draft.familyHistory;
  if (draft.familyHistory === 'Co') {
    change.familyHistoryDetails = text(draft.familyHistoryDetails);
    if (!change.familyHistoryDetails) errors.familyHistoryDetails = 'Ghi rõ tiền sử gia đình.';
  }
  if (draft.treatedBefore) change.treatedBeforeFirstVisit = draft.treatedBefore === 'yes';

  return { change, errors };
}

const OUTCOME_OPTIONS = TREATMENT_OUTCOMES.map((value) => ({ value, label: TREATMENT_OUTCOME_LABEL[value] }));
const FAMILY_OPTIONS = FAMILY_HISTORIES.map((value) => ({ value, label: FAMILY_HISTORY_LABEL[value] }));
const YES_NO_OPTIONS: { value: YesNo; label: string }[] = [
  { value: 'yes', label: 'Có' },
  { value: 'no', label: 'Không' },
];
const STATUS_OPTIONS = RECORD_STATUSES.map((value) => ({ value, label: RECORD_STATUS_LABEL[value] }));

type GeneralFormProps = {
  record: MedicalRecordDetail;
  saving: boolean;
  /** The backend's message when the last save failed. */
  saveError?: string;
  /** `status` is given only when the doctor picked a status other than the record's: it is a separate call on the backend. */
  onSave: (change: GeneralInfoChange, status?: RecordStatus) => void;
  onCancel: () => void;
};

/** D3 "Thông tin chung" in edit mode: the general fields of MEDICAL_RECORDS_UPDATE_MEDICAL_RECORD. */
export function GeneralForm({ record, saving, saveError, onSave, onCancel }: GeneralFormProps) {
  const [draft, setDraft] = useState<Draft>(() => toDraft(record));
  const [errors, setErrors] = useState<Errors>({});

  function set<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  }

  function handleSave() {
    const result = toChange(draft);
    setErrors(result.errors);
    if (Object.values(result.errors).every((error) => !error)) {
      onSave(result.change, draft.status === record.status ? undefined : draft.status);
    }
  }

  return (
    <View style={styles.form}>
      <TextField
        label="Chẩn đoán tuyến trước"
        value={draft.referralDiagnosis}
        onChangeText={(value) => set('referralDiagnosis', value)}
        multiline
      />
      <TextField
        label="Chẩn đoán ban đầu tại phòng khám"
        value={draft.initialClinicDiagnosis}
        onChangeText={(value) => set('initialClinicDiagnosis', value)}
        multiline
      />
      <TextField
        label="Thời gian khởi phát (tuần)"
        value={draft.onsetWeeks}
        onChangeText={(value) => set('onsetWeeks', value)}
        keyboardType="decimal-pad"
        error={errors.onsetWeeks}
      />
      <TextField
        label="Thời điểm khám lần đầu"
        placeholder="25/12/2026 08:30"
        value={draft.firstExaminationAt}
        onChangeText={(value) => set('firstExaminationAt', value)}
        error={errors.firstExaminationAt}
      />
      <TextField
        label="Bắt đầu điều trị ngoại trú"
        placeholder="25/12/2026"
        value={draft.outpatientStart}
        onChangeText={(value) => set('outpatientStart', value)}
        error={errors.outpatientStart}
      />
      <TextField
        label="Kết thúc điều trị ngoại trú"
        placeholder="25/12/2026"
        value={draft.outpatientEnd}
        onChangeText={(value) => set('outpatientEnd', value)}
        error={errors.outpatientEnd}
      />
      <FieldRow label="Kết quả điều trị (BHYT)">
        <ChoiceGroup
          accessibilityLabel="Kết quả điều trị"
          options={OUTCOME_OPTIONS}
          value={draft.insuranceOutcome}
          onChange={(value) => set('insuranceOutcome', value)}
          layout="list"
        />
      </FieldRow>
      <FieldRow label="Tiền sử gia đình">
        <ChoiceGroup
          accessibilityLabel="Tiền sử gia đình"
          options={FAMILY_OPTIONS}
          value={draft.familyHistory}
          onChange={(value) => set('familyHistory', value)}
        />
      </FieldRow>
      {draft.familyHistory === 'Co' ? (
        <TextField
          label="Ghi rõ tiền sử gia đình"
          value={draft.familyHistoryDetails}
          onChangeText={(value) => set('familyHistoryDetails', value)}
          error={errors.familyHistoryDetails}
          multiline
        />
      ) : null}
      <FieldRow label="Đã điều trị trước khi khám">
        <ChoiceGroup
          accessibilityLabel="Đã điều trị trước khi khám"
          options={YES_NO_OPTIONS}
          value={draft.treatedBefore}
          onChange={(value) => set('treatedBefore', value)}
        />
      </FieldRow>
      <FieldRow label="Trạng thái hồ sơ">
        <ChoiceGroup
          accessibilityLabel="Trạng thái hồ sơ"
          options={STATUS_OPTIONS}
          value={draft.status}
          onChange={(value) => set('status', value)}
        />
      </FieldRow>

      <ThemedText themeColor="inkTertiary" style={styles.note}>
        Ô để trống thì giữ nguyên giá trị cũ: máy chủ chưa cho xoá một trường đã nhập.
      </ThemedText>
      {saveError ? (
        <ThemedText themeColor="error" style={styles.note}>
          {saveError}
        </ThemedText>
      ) : null}
      <View style={styles.actions}>
        <View style={styles.action}>
          <Button label="Huỷ" variant="secondary" shape="pill" onPress={onCancel} disabled={saving} />
        </View>
        <View style={styles.action}>
          <Button label="Lưu" shape="pill" onPress={handleSave} loading={saving} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: 16,
  },
  note: {
    fontSize: 13,
    lineHeight: 20,
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
  },
  action: {
    flex: 1,
  },
});
