import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { listExams } from '@/doctor/api/exams';
import {
  FAMILY_HISTORY_LABEL,
  getMedicalRecord,
  isRecordClosed,
  RECORD_SECTION_LABEL,
  recordCode,
  recordSections,
  sectionHasData,
  TREATMENT_OUTCOME_LABEL,
  type MedicalRecordDetail,
} from '@/doctor/api/medical-records';
import { getRecordForm, patientForm } from '@/doctor/api/record-forms';
import { sectionGroups } from '@/doctor/api/record-sections';
import { formatDay, formatMoment } from '@/doctor/components/medical-record/dates';
import { LoadError } from '@/doctor/components/medical-record/load-error';
import { PartCard } from '@/doctor/components/medical-record/part-card';
import { RecordStatusTag } from '@/doctor/components/medical-record/record-status-tag';
import { VisitTimeline } from '@/doctor/components/medical-record/visit-card';
import { ScreenHeader } from '@/patient/components/lesions/screen-header';
import { InfoRows, yesNo } from '@/patient/components/records/info-rows';
import { RecordFiles } from '@/patient/components/records/record-files';
import { SectionView } from '@/patient/components/records/section-view';
import { useLoad } from '@/patient/logic/use-load';
import { Routes } from '@/routes';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { RecordTypeTag, recordTone } from '@/shared/components/flat-records/record-tags';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

function GeneralCard({ record }: { record: MedicalRecordDetail }) {
  const outpatient = [formatDay(record.outpatientStart), formatDay(record.outpatientEnd)].filter(Boolean).join(' – ');
  const family = record.familyHistory ? FAMILY_HISTORY_LABEL[record.familyHistory] : null;
  return (
    <PartCard title="Thông tin hồ sơ" icon="FileTextOutlined" tone="primary">
      <View style={styles.tags}>
        <RecordTypeTag type={record.type} tone={recordTone(record.type)} fontSize={13} />
        <RecordStatusTag status={record.status} />
      </View>
      <InfoRows
        rows={[
          { label: 'Chẩn đoán của phòng khám', value: record.initialClinicDiagnosis },
          { label: 'Chẩn đoán nơi giới thiệu', value: record.referralDiagnosis },
          { label: 'Thời gian mắc bệnh', value: record.onsetWeeks == null ? null : `${record.onsetWeeks} tuần` },
          { label: 'Khám lần đầu', value: formatMoment(record.firstExaminationAt) },
          { label: 'Điều trị ngoại trú', value: outpatient },
          { label: 'Đã điều trị trước lần khám đầu', value: yesNo(record.treatedBeforeFirstVisit) },
          {
            label: 'Tiền sử gia đình',
            value: family ? [family, record.familyHistoryDetails].filter(Boolean).join(': ') : null,
          },
          {
            label: 'Kết quả điều trị',
            value: record.insuranceOutcome ? TREATMENT_OUTCOME_LABEL[record.insuranceOutcome] : null,
          },
        ]}
      />
    </PartCard>
  );
}

function Exams({ recordId }: { recordId: string }) {
  const router = useRouter();
  const load = useCallback(() => listExams(recordId), [recordId]);
  const { state, reload } = useLoad(load);

  return (
    <View style={styles.block}>
      <ThemedText accessibilityRole="header" style={styles.heading}>
        Các lần khám
      </ThemedText>
      {state.kind === 'loading' ? <ActivityIndicator color={Colors.primary} accessibilityLabel="Đang tải các lần khám" /> : null}
      {state.kind === 'error' ? <LoadError title="Không tải được các lần khám" error={state.error} onRetry={reload} /> : null}
      {state.kind === 'ready' && state.data.length === 0 ? (
        <ThemedText themeColor="inkTertiary" style={styles.note}>
          Hồ sơ chưa có lần khám nào.
        </ThemedText>
      ) : null}
      {state.kind === 'ready' && state.data.length > 0 ? (
        <VisitTimeline exams={state.data} onOpen={(exam) => router.push(Routes.patient.myExam(recordId, exam.id))} />
      ) : null}
    </View>
  );
}

/**
 * Task 7.12: the way to the patient's declaration. Shown for an open record whose template has a section for the patient; when
 * the template cannot be read it still shows, and the screen behind it says why and offers a retry.
 */
function DeclarationLink({ recordId, templateId }: { recordId: string; templateId: string }) {
  const router = useRouter();
  const load = useCallback(() => getRecordForm(templateId), [templateId]);
  const { state } = useLoad(load);

  if (state.kind === 'loading' || (state.kind === 'ready' && patientForm(state.data).sections.length === 0)) {
    return null;
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Khai báo của bạn"
      onPress={() => router.push(Routes.patient.myRecordForm(recordId))}
      style={({ pressed }) => [styles.link, pressed && styles.pressed]}>
      <View style={styles.linkTile}>
        <AntIcon name="FormOutlined" size={18} color={Colors.primary} />
      </View>
      <View style={styles.linkText}>
        <ThemedText style={styles.linkTitle}>Khai báo của bạn</ThemedText>
        <ThemedText themeColor="inkTertiary" style={styles.linkMeta}>
          Trả lời câu hỏi để bác sĩ xem trước buổi khám
        </ThemedText>
      </View>
      <AntIcon name="RightOutlined" size={14} color={Colors.textSecondary} />
    </Pressable>
  );
}

/**
 * P12, one of the patient's records (task 6.6), read only: type, status, diagnoses and history the doctor wrote, the
 * exams (each opens P13), the prescriptions (P14) and the photos and files (task 6.8).
 */
export default function MyRecordScreen() {
  const router = useRouter();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const load = useCallback(() => getMedicalRecord(id), [id]);
  const { state, reload } = useLoad(load);
  const record = state.kind === 'ready' ? state.data : undefined;
  const sections = record ? recordSections(record.type).filter((key) => sectionHasData(record.sections[key])) : [];

  return (
    <AuthBackground>
      <ScreenHeader title={`Hồ sơ ${recordCode(id)}`} />
      <ScrollView contentContainerStyle={styles.content}>
        {state.kind === 'loading' ? <ActivityIndicator color={Colors.primary} size="large" accessibilityLabel="Đang tải hồ sơ" /> : null}
        {state.kind === 'error' ? <LoadError title="Không tải được hồ sơ" error={state.error} onRetry={reload} /> : null}
        {record ? (
          <>
            <GeneralCard record={record} />
            {record.templateId && !isRecordClosed(record.status) ? (
              <DeclarationLink recordId={id} templateId={record.templateId} />
            ) : null}
            {sections.map((key) => (
              <PartCard key={key} title={RECORD_SECTION_LABEL[key]} icon="ProfileOutlined">
                <SectionView groups={sectionGroups(key, record.type)} data={record.sections[key]} />
              </PartCard>
            ))}

            <Exams recordId={id} />

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Đơn thuốc"
              onPress={() => router.push(Routes.patient.myPrescriptions(id))}
              style={({ pressed }) => [styles.link, pressed && styles.pressed]}>
              <View style={styles.linkTile}>
                <AntIcon name="MedicineBoxOutlined" size={18} color={Colors.primary} />
              </View>
              <View style={styles.linkText}>
                <ThemedText style={styles.linkTitle}>Đơn thuốc</ThemedText>
                <ThemedText themeColor="inkTertiary" style={styles.linkMeta}>
                  Thuốc bác sĩ kê và thuốc cần ngừng trước lần khám sau
                </ThemedText>
              </View>
              <AntIcon name="RightOutlined" size={14} color={Colors.textSecondary} />
            </Pressable>

            <View style={styles.block}>
              <ThemedText accessibilityRole="header" style={styles.heading}>
                Ảnh và tệp
              </ThemedText>
              <RecordFiles recordId={id} closed={isRecordClosed(record.status)} />
            </View>
          </>
        ) : null}
      </ScrollView>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 20,
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 32,
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-end',
    gap: 8,
  },
  block: {
    gap: 12,
  },
  heading: {
    fontSize: 18,
    lineHeight: 26,
    fontWeight: 700,
  },
  note: {
    fontSize: 14,
    lineHeight: 22,
  },
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 64,
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
  },
  pressed: {
    opacity: 0.85,
  },
  linkTile: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: Colors.primarySoft,
  },
  linkText: {
    flex: 1,
    gap: 2,
  },
  linkTitle: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 700,
  },
  linkMeta: {
    fontSize: 13,
    lineHeight: 18,
  },
});
