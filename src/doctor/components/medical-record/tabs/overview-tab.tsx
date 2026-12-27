import type { ReactNode } from 'react';
import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  canClaimRecord,
  FAMILY_HISTORY_LABEL,
  isRecordClosed,
  isTakenByOtherDoctor,
  RECORD_STATUS_LABEL,
  RECORD_TYPE_LABEL,
  TREATMENT_OUTCOME_LABEL,
  type GeneralInfoChange,
  type MedicalRecordDetail,
  type RecordStatus,
} from '@/doctor/api/medical-records';
import type { Patient } from '@/doctor/api/patients';
import { formatDay, formatMoment } from '@/doctor/components/medical-record/dates';
import { GeneralForm } from '@/doctor/components/medical-record/general-form';
import { genderLabel } from '@/doctor/components/patients/format';
import { ageFrom } from '@/doctor/components/worklist/format';
import { ApiError } from '@/shared/api/client';
import { reachableMedia } from '@/shared/api/media-url';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import type { AntIconName } from '@/shared/components/icons/ant-icon-paths';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { showAlert } from '@/shared/components/ui/dialog';
import { Colors } from '@/shared/constants/theme';

type Tone = 'primary' | 'orange' | 'cyan' | 'violet' | 'green' | 'gold';

/** Tile and glyph colours of each tone, taken from the tag palette so the tab matches the rest of the app. */
const TONES: Record<Tone, { bg: string; fg: string }> = {
  primary: { bg: Colors.primarySoft, fg: Colors.primary },
  orange: { bg: Colors.tagNewBg, fg: Colors.tagNewText },
  cyan: { bg: Colors.tagCyanBg, fg: Colors.tagCyanText },
  violet: { bg: Colors.tagPurpleBg, fg: Colors.iconPurple },
  green: { bg: Colors.successSoft, fg: Colors.success },
  gold: { bg: Colors.tagGoldBg, fg: Colors.tagGoldText },
};

type OverviewTabProps = {
  record: MedicalRecordDetail;
  /** The patient's profile from `/doctor/patients/{id}`; absent while it loads or when it failed (the cards then stay out). */
  patient?: Patient;
  /** Saves the general fields; rejects with the backend's error. */
  onSaveGeneral: (change: GeneralInfoChange) => Promise<void>;
  onChangeStatus: (status: RecordStatus) => Promise<void>;
  /** The doctor takes charge of the record; rejects with the backend's error (403 when another doctor got there first). */
  onClaim: () => Promise<void>;
  onDelete: () => Promise<void>;
};

function messageOf(error: unknown): string {
  return error instanceof ApiError ? error.message : 'Không lưu được. Kiểm tra kết nối rồi thử lại.';
}

function Stat({ label, value, tone }: { label: string; value: string; tone: Tone }) {
  const look = TONES[tone];
  return (
    <View accessible accessibilityLabel={`${label}: ${value}`} style={[styles.stat, { backgroundColor: look.bg }]}>
      <ThemedText style={[styles.statLabel, { color: look.fg }]}>{label}</ThemedText>
      <ThemedText numberOfLines={2} style={[styles.statValue, { color: look.fg }]}>
        {value}
      </ThemedText>
    </View>
  );
}

function InfoCard({ title, icon, tone, children }: { title: string; icon: AntIconName; tone: Tone; children: ReactNode }) {
  const look = TONES[tone];
  return (
    <View style={styles.card}>
      <View style={styles.cardHead}>
        <View style={[styles.tile, { backgroundColor: look.bg }]}>
          <AntIcon name={icon} size={16} color={look.fg} />
        </View>
        <ThemedText accessibilityRole="header" style={styles.cardTitle}>
          {title}
        </ThemedText>
      </View>
      {children}
    </View>
  );
}

function Field({ label, value, icon, tone }: { label: string; value: string; icon: AntIconName; tone: Tone }) {
  const look = TONES[tone];
  return (
    <View style={styles.field}>
      <View style={[styles.fieldIcon, { backgroundColor: look.bg }]}>
        <AntIcon name={icon} size={14} color={look.fg} />
      </View>
      <View style={styles.fieldText}>
        <ThemedText themeColor="inkTertiary" style={styles.label}>
          {label}
        </ThemedText>
        {value ? (
          <ThemedText style={styles.value}>{value}</ThemedText>
        ) : (
          <View style={styles.empty}>
            <ThemedText themeColor="inkTertiary" style={styles.emptyText}>
              Chưa nhập
            </ThemedText>
          </View>
        )}
      </View>
    </View>
  );
}

type Row = { label: string; value: string | undefined; icon: AntIconName };

/** The rows that have a value: a field the backend leaves null is hidden, not shown as "Chưa nhập". */
function filled(rows: Row[]): (Row & { value: string })[] {
  return rows.filter((row): row is Row & { value: string } => Boolean(row.value));
}

/** "Thông tin bệnh nhân" of D3: the contact, insurance and emergency details of the patient, from `/doctor/patients/{id}`. */
function PatientInfoCard({ patient }: { patient: Patient }) {
  const age = patient.birthDate ? ageFrom(patient.birthDate, new Date()) : undefined;
  const birth = patient.birthDate
    ? `${formatDay(patient.birthDate)}${age === undefined ? '' : ` (${age} tuổi)`}`
    : patient.birthYear
      ? `Năm ${patient.birthYear}`
      : undefined;
  const insurance = [patient.insuranceNumber, patient.insuranceUntil ? `đến ${formatDay(patient.insuranceUntil)}` : undefined]
    .filter(Boolean)
    .join(' · ');
  const emergency = [patient.emergencyContactName, patient.emergencyContactPhone].filter(Boolean).join(' · ');
  const rows = filled([
    { label: 'Ngày sinh', value: birth, icon: 'CalendarOutlined' },
    { label: 'Giới tính', value: genderLabel(patient.gender) || undefined, icon: 'UserOutlined' },
    { label: 'Số điện thoại', value: patient.phone, icon: 'PhoneOutlined' },
    { label: 'Địa chỉ', value: patient.address, icon: 'HomeOutlined' },
    { label: 'Nghề nghiệp', value: patient.occupation, icon: 'IdcardOutlined' },
    { label: 'Dân tộc', value: patient.ethnicity, icon: 'TeamOutlined' },
    { label: 'Bảo hiểm y tế', value: insurance || undefined, icon: 'SafetyCertificateOutlined' },
    { label: 'Liên hệ khẩn cấp', value: emergency || undefined, icon: 'WarningOutlined' },
  ]);

  return (
    <InfoCard title="Thông tin bệnh nhân" icon="UserOutlined" tone="primary">
      {patient.avatarUrl ? (
        <Image
          accessibilityLabel={`Ảnh của ${patient.name}`}
          source={reachableMedia(patient.avatarUrl)}
          style={styles.avatar}
          contentFit="cover"
        />
      ) : null}
      {rows.map((row) => (
        <Field key={row.label} label={row.label} value={row.value} icon={row.icon} tone="primary" />
      ))}
    </InfoCard>
  );
}

/** "Hồ sơ đang mở" of D3: where the patient's open record stands (latest visit, UAS7, UCT, DLQI). Hidden when it has none. */
function OpenRecordCard({ patient }: { patient: Patient }) {
  const open = patient.currentRecord;
  if (!open) return null;
  const visit = [open.visitNumber === undefined ? undefined : `Lần ${open.visitNumber}`, open.visitDate ? formatDay(open.visitDate) : undefined]
    .filter(Boolean)
    .join(' · ');
  const rows = filled([
    { label: 'Loại hồ sơ', value: open.type ? RECORD_TYPE_LABEL[open.type] : undefined, icon: 'FileTextOutlined' },
    { label: 'Lần khám gần nhất', value: visit || undefined, icon: 'CalendarOutlined' },
    { label: 'UAS7 gần nhất', value: open.latestUas7 === undefined ? undefined : String(open.latestUas7), icon: 'LineChartOutlined' },
    { label: 'UCT gần nhất', value: open.latestUct === undefined ? undefined : String(open.latestUct), icon: 'DashboardOutlined' },
    { label: 'DLQI gần nhất', value: open.latestDlqi === undefined ? undefined : String(open.latestDlqi), icon: 'DashboardOutlined' },
  ]);
  if (rows.length === 0) return null;

  return (
    <InfoCard title="Hồ sơ đang mở của bệnh nhân" icon="FileTextOutlined" tone="orange">
      {rows.map((row) => (
        <Field key={row.label} label={row.label} value={row.value} icon={row.icon} tone="orange" />
      ))}
    </InfoCard>
  );
}

/**
 * D3 "Tổng quan": three colour chips with the short facts, then the general fields in cards (diagnosis, visits and
 * treatment, history), the record's status and deleting it. A closed record is read only.
 */
export function OverviewTab({ record, patient, onSaveGeneral, onChangeStatus, onClaim, onDelete }: OverviewTabProps) {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const closed = isRecordClosed(record.status);

  /** Saves the general fields, then the status when the doctor picked another one (a separate call on the backend). */
  async function saveGeneral(change: GeneralInfoChange, status?: RecordStatus) {
    setSaving(true);
    setSaveError(undefined);
    try {
      await onSaveGeneral(change);
      if (status) {
        await onChangeStatus(status);
      }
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
      showAlert(failTitle, messageOf(error));
    } finally {
      setBusy(false);
    }
  }

  function requestSave(change: GeneralInfoChange, status?: RecordStatus) {
    if (status && isRecordClosed(status)) {
      // Completed and cancelled are final: the screens never move a record out of them.
      showAlert(
        `Chuyển sang "${RECORD_STATUS_LABEL[status]}"?`,
        'Sau bước này hồ sơ chỉ còn xem, không sửa được nữa.',
        [
          { text: 'Huỷ', style: 'cancel' },
          { text: 'Đồng ý', onPress: () => void saveGeneral(change, status) },
        ],
      );
      return;
    }
    void saveGeneral(change, status);
  }

  async function claim() {
    setBusy(true);
    try {
      await onClaim();
    } catch (error) {
      showAlert(
        'Không nhận được hồ sơ',
        isTakenByOtherDoctor(error) ? 'Hồ sơ đã có bác sĩ khác phụ trách.' : messageOf(error),
      );
    } finally {
      setBusy(false);
    }
  }

  function confirmDelete() {
    showAlert('Xoá hồ sơ này?', 'Chỉ xoá được hồ sơ chưa có phiên khám. Không khôi phục lại được.', [
      { text: 'Huỷ', style: 'cancel' },
      { text: 'Xoá', style: 'destructive', onPress: () => void run(onDelete, 'Không xoá được hồ sơ') },
    ]);
  }

  const outpatient = [formatDay(record.outpatientStart), formatDay(record.outpatientEnd)];
  const typeLabel = record.type ? RECORD_TYPE_LABEL[record.type] : '';
  const onset = record.onsetWeeks === null ? '' : `${record.onsetWeeks} tuần`;
  const treated = record.treatedBeforeFirstVisit === null ? '' : record.treatedBeforeFirstVisit ? 'Có' : 'Không';
  const family = record.familyHistory
    ? [FAMILY_HISTORY_LABEL[record.familyHistory], record.familyHistoryDetails].filter(Boolean).join(': ')
    : '';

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
          onSave={requestSave}
          onCancel={() => {
            setEditing(false);
            setSaveError(undefined);
          }}
        />
      ) : (
        <>
          {canClaimRecord(record.status) ? (
            <View style={styles.claim}>
              <ThemedText style={styles.claimText}>
                Hồ sơ chưa có bác sĩ phụ trách. Bấm nhận, hoặc lưu bất kỳ thông tin nào, bạn sẽ thành bác sĩ phụ trách và
                chỉ bạn sửa được hồ sơ này.
              </ThemedText>
              <Button label="Nhận hồ sơ" shape="pill" onPress={() => void claim()} disabled={busy} />
            </View>
          ) : null}
          {patient ? <PatientInfoCard patient={patient} /> : null}
          {patient ? <OpenRecordCard patient={patient} /> : null}
          <View style={styles.stats}>
            <Stat label="Loại" value={typeLabel || '—'} tone={record.type === 'MAN' ? 'violet' : 'orange'} />
            <Stat label="Khởi phát" value={onset || '—'} tone="cyan" />
            <Stat label="Đã điều trị" value={treated || '—'} tone="gold" />
          </View>

          <InfoCard title="Chẩn đoán" icon="FileDoneOutlined" tone="violet">
            <Field label="Chẩn đoán tuyến trước" value={record.referralDiagnosis} icon="FileTextOutlined" tone="violet" />
            <Field
              label="Chẩn đoán ban đầu tại phòng khám"
              value={record.initialClinicDiagnosis}
              icon="ProfileOutlined"
              tone="violet"
            />
          </InfoCard>

          <InfoCard title="Thăm khám và điều trị" icon="CalendarOutlined" tone="cyan">
            <Field label="Khám lần đầu" value={formatMoment(record.firstExaminationAt)} icon="ClockCircleOutlined" tone="cyan" />
            <Field
              label="Điều trị ngoại trú"
              value={outpatient.some(Boolean) ? outpatient.map((day) => day || '…').join(' – ') : ''}
              icon="MedicineBoxOutlined"
              tone="cyan"
            />
            <Field
              label="Kết quả điều trị (BHYT)"
              value={record.insuranceOutcome ? TREATMENT_OUTCOME_LABEL[record.insuranceOutcome] : ''}
              icon="CheckCircleOutlined"
              tone="cyan"
            />
          </InfoCard>

          <InfoCard title="Tiền sử" icon="TeamOutlined" tone="green">
            <Field label="Tiền sử gia đình" value={family} icon="TeamOutlined" tone="green" />
          </InfoCard>
        </>
      )}

      {closed ? (
        <ThemedText themeColor="inkSecondary" style={styles.note}>
          Hồ sơ đã {record.status === 'completed' ? 'hoàn tất' : 'huỷ'}: chỉ còn xem.
        </ThemedText>
      ) : null}

      {!closed ? (
        <View style={styles.delete}>
          <Button label="Xoá" variant="destructive" shape="pill" onPress={confirmDelete} disabled={busy} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  claim: {
    gap: 12,
    padding: 16,
    borderRadius: 20,
    backgroundColor: Colors.warningSoft,
  },
  claimText: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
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
    fontSize: 18,
    lineHeight: 26,
    fontWeight: 700,
  },
  stats: {
    flexDirection: 'row',
    gap: 8,
  },
  stat: {
    flex: 1,
    gap: 2,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 16,
  },
  statLabel: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 600,
    opacity: 0.85,
  },
  statValue: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: 700,
  },
  card: {
    gap: 14,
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
  cardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.primarySoft,
  },
  tile: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
  },
  cardTitle: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: 700,
  },
  field: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  fieldIcon: {
    width: 28,
    height: 28,
    marginTop: 2,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
  },
  fieldText: {
    flex: 1,
    gap: 2,
  },
  label: {
    fontSize: 13,
    lineHeight: 20,
  },
  value: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  empty: {
    alignSelf: 'flex-start',
    paddingVertical: 2,
    paddingHorizontal: 10,
    borderRadius: 999,
    backgroundColor: Colors.fillTertiary,
  },
  emptyText: {
    fontSize: 13,
    lineHeight: 20,
  },
  note: {
    fontSize: 14,
    lineHeight: 22,
  },
  delete: {
    marginTop: 4,
  },
});
