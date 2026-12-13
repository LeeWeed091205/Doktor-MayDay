import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';

import {
  FAMILY_HISTORY_LABEL,
  isRecordClosed,
  RECORD_STATUSES,
  RECORD_STATUS_LABEL,
  RECORD_TYPE_LABEL,
  TREATMENT_OUTCOME_LABEL,
  type GeneralInfoChange,
  type MedicalRecordDetail,
  type RecordStatus,
} from '@/doctor/api/medical-records';
import { formatDay, formatMoment } from '@/doctor/components/medical-record/dates';
import { GeneralForm } from '@/doctor/components/medical-record/general-form';
import { ApiError } from '@/shared/api/client';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { FilterChip } from '@/shared/components/ui/filter-chip';
import { Colors, Radius } from '@/shared/constants/theme';

type OverviewTabProps = {
  record: MedicalRecordDetail;
  /** Saves the general fields; rejects with the backend's error. */
  onSaveGeneral: (change: GeneralInfoChange) => Promise<void>;
  onChangeStatus: (status: RecordStatus) => Promise<void>;
  onDelete: () => Promise<void>;
};

function messageOf(error: unknown): string {
  return error instanceof ApiError ? error.message : 'Không lưu được. Kiểm tra kết nối rồi thử lại.';
}

/** D3 "Tổng quan": the general fields of the record, its status and deleting it. A closed record is read only. */
export function OverviewTab({ record, onSaveGeneral, onChangeStatus, onDelete }: OverviewTabProps) {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const closed = isRecordClosed(record.status);

  async function saveGeneral(change: GeneralInfoChange) {
    setSaving(true);
    setSaveError(undefined);
    try {
      await onSaveGeneral(change);
      setEditing(false);
    } catch (error) {
      setSaveError(messageOf(error));
    } finally {
      setSaving(false);
    }
  }

  async function run(action: () => Promise<void>, failTitle: string) {
    setBusy(true);
    try {
      await action();
    } catch (error) {
      Alert.alert(failTitle, messageOf(error));
    } finally {
      setBusy(false);
    }
  }

  function pickStatus(status: RecordStatus) {
    if (status === record.status || busy) return;
    if (isRecordClosed(status)) {
      // Completed and cancelled are final: the screens never move a record out of them.
      Alert.alert(
        `Chuyển sang "${RECORD_STATUS_LABEL[status]}"?`,
        'Sau bước này hồ sơ chỉ còn xem, không sửa được nữa.',
        [
          { text: 'Huỷ', style: 'cancel' },
          { text: 'Đồng ý', onPress: () => void run(() => onChangeStatus(status), 'Không đổi được trạng thái') },
        ],
      );
      return;
    }
    void run(() => onChangeStatus(status), 'Không đổi được trạng thái');
  }

  function confirmDelete() {
    Alert.alert('Xoá hồ sơ này?', 'Chỉ xoá được hồ sơ chưa có phiên khám. Không khôi phục lại được.', [
      { text: 'Huỷ', style: 'cancel' },
      { text: 'Xoá', style: 'destructive', onPress: () => void run(onDelete, 'Không xoá được hồ sơ') },
    ]);
  }

  const outpatient = [formatDay(record.outpatientStart), formatDay(record.outpatientEnd)];
  const rows: { label: string; value: string }[] = [
    { label: 'Loại bệnh án', value: record.type ? RECORD_TYPE_LABEL[record.type] : '' },
    { label: 'Chẩn đoán tuyến trước', value: record.referralDiagnosis },
    { label: 'Chẩn đoán ban đầu tại phòng khám', value: record.initialClinicDiagnosis },
    { label: 'Thời gian khởi phát', value: record.onsetWeeks === null ? '' : `${record.onsetWeeks} tuần` },
    { label: 'Khám lần đầu', value: formatMoment(record.firstExaminationAt) },
    { label: 'Điều trị ngoại trú', value: outpatient.some(Boolean) ? outpatient.map((day) => day || '…').join(' – ') : '' },
    { label: 'Kết quả điều trị (BHYT)', value: record.insuranceOutcome ? TREATMENT_OUTCOME_LABEL[record.insuranceOutcome] : '' },
    {
      label: 'Tiền sử gia đình',
      value: record.familyHistory
        ? [FAMILY_HISTORY_LABEL[record.familyHistory], record.familyHistoryDetails].filter(Boolean).join(': ')
        : '',
    },
    {
      label: 'Đã điều trị trước khi khám',
      value: record.treatedBeforeFirstVisit === null ? '' : record.treatedBeforeFirstVisit ? 'Có' : 'Không',
    },
  ];

  return (
    <View style={styles.tab}>
      <View style={styles.sectionHead}>
        <ThemedText accessibilityRole="header" style={styles.sectionTitle}>
          Thông tin chung
        </ThemedText>
        {!closed && !editing ? (
          <View style={styles.editButton}>
            <Button label="Sửa" variant="secondary" shape="pill" onPress={() => setEditing(true)} />
          </View>
        ) : null}
      </View>

      {editing ? (
        <GeneralForm
          record={record}
          saving={saving}
          saveError={saveError}
          onSave={(change) => void saveGeneral(change)}
          onCancel={() => {
            setEditing(false);
            setSaveError(undefined);
          }}
        />
      ) : (
        <View style={styles.card}>
          {rows.map((row) => (
            <View key={row.label} style={styles.row}>
              <ThemedText themeColor="inkTertiary" style={styles.label}>
                {row.label}
              </ThemedText>
              <ThemedText themeColor={row.value ? 'text' : 'inkTertiary'} style={styles.value}>
                {row.value || 'Chưa nhập'}
              </ThemedText>
            </View>
          ))}
        </View>
      )}

      <ThemedText accessibilityRole="header" style={styles.sectionTitle}>
        Trạng thái
      </ThemedText>
      {closed ? (
        <ThemedText themeColor="inkSecondary" style={styles.note}>
          Hồ sơ đã {record.status === 'completed' ? 'hoàn tất' : 'huỷ'}: chỉ còn xem.
        </ThemedText>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {RECORD_STATUSES.map((status) => (
            <FilterChip
              key={status}
              label={RECORD_STATUS_LABEL[status]}
              selected={record.status === status}
              disabled={busy}
              onPress={() => pickStatus(status)}
            />
          ))}
        </ScrollView>
      )}

      {!closed ? (
        <View style={styles.delete}>
          <Button label="Xoá hồ sơ" variant="destructive" shape="pill" onPress={confirmDelete} disabled={busy} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  tab: {
    gap: 16,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  editButton: {
    minWidth: 96,
  },
  sectionTitle: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: 600,
  },
  card: {
    gap: 10,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: Radius.card,
    backgroundColor: Colors.fillQuaternary,
  },
  row: {
    gap: 2,
  },
  label: {
    fontSize: 13,
    lineHeight: 20,
  },
  value: {
    fontSize: 15,
    lineHeight: 22,
  },
  note: {
    fontSize: 14,
    lineHeight: 22,
  },
  chips: {
    gap: 8,
  },
  delete: {
    marginTop: 8,
  },
});
