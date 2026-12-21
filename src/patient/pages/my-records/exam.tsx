import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { getLabResults, getStimulation, labGroups, STIMULATION_SESSION_GROUPS } from '@/doctor/api/exam-orders';
import { findingsGroups, listLesionDetails, listVitalSigns, type VitalSigns } from '@/doctor/api/exam-findings';
import { EXAM_STATUS_LABEL, getExam, type ExamDetail } from '@/doctor/api/exams';
import { recordCode, RECORD_TYPE_LABEL, type RecordType } from '@/doctor/api/medical-records';
import { formatDay, formatMoment } from '@/doctor/components/medical-record/dates';
import { LoadError } from '@/doctor/components/medical-record/load-error';
import { PartCard, PartRow, type PartTone } from '@/doctor/components/medical-record/part-card';
import { examTitle } from '@/doctor/components/medical-record/tabs/exams-tab';
import { ScreenHeader } from '@/patient/components/lesions/screen-header';
import { ExamScoresCard } from '@/patient/components/records/exam-scores-card';
import { InfoRows, yesNo } from '@/patient/components/records/info-rows';
import { PreVisitReportEntry, takesPreVisitReport } from '@/patient/components/records/pre-visit-report-entry';
import { SectionView } from '@/patient/components/records/section-view';
import { useLoad } from '@/patient/logic/use-load';
import { Routes } from '@/routes';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import type { AntIconName } from '@/shared/components/icons/ant-icon-paths';
import { ThemedText } from '@/shared/components/themed-text';
import { StatusBadge } from '@/shared/components/ui/status-badge';
import { Colors } from '@/shared/constants/theme';

type LoadedPartProps<T> = {
  title: string;
  icon: AntIconName;
  tone?: PartTone;
  load: () => Promise<T>;
  children: (data: T) => ReactNode;
};

/** One part of the exam in its card, read on its own: a part that fails shows its error and "Thử lại", the others still show. */
function LoadedPart<T>({ title, icon, tone, load, children }: LoadedPartProps<T>) {
  const { state, reload } = useLoad(load);
  return (
    <PartCard title={title} icon={icon} tone={tone}>
      {state.kind === 'loading' ? <ActivityIndicator color={Colors.primary} accessibilityLabel={`Đang tải ${title.toLowerCase()}`} /> : null}
      {state.kind === 'error' ? <LoadError title={`Không tải được ${title.toLowerCase()}`} error={state.error} onRetry={reload} /> : null}
      {state.kind === 'ready' ? children(state.data) : null}
    </PartCard>
  );
}

function Empty({ children }: { children: string }) {
  return (
    <ThemedText themeColor="inkTertiary" style={styles.note}>
      {children}
    </ThemedText>
  );
}

function vitalsLine(vital: VitalSigns): string {
  const pressure = vital.systolic != null && vital.diastolic != null ? `HA ${vital.systolic}/${vital.diastolic} mmHg` : '';
  return [
    vital.temperature != null ? `${vital.temperature} °C` : '',
    vital.heartRate != null ? `Mạch ${vital.heartRate} lần/phút` : '',
    pressure,
    vital.respiratoryRate != null ? `Nhịp thở ${vital.respiratoryRate} lần/phút` : '',
    vital.spo2 != null ? `SpO2 ${vital.spo2}%` : '',
    vital.consciousness,
  ]
    .filter(Boolean)
    .join(' · ');
}

function ExamParts({ recordId, exam }: { recordId: string; exam: ExamDetail }) {
  const examId = exam.id;
  const type: RecordType | null = exam.recordType;
  const loadVitals = useCallback(() => listVitalSigns(examId), [examId]);
  const loadLesions = useCallback(() => listLesionDetails(examId, type), [examId, type]);
  const loadLabs = useCallback(() => getLabResults(examId), [examId]);
  const loadStimulation = useCallback(() => getStimulation(recordId, examId), [recordId, examId]);

  return (
    <>
      <PartCard title="Khám lâm sàng" icon="FormOutlined">
        <SectionView groups={findingsGroups(type)} data={exam.clinicalFindings} />
      </PartCard>

      <LoadedPart title="Sinh hiệu" icon="DashboardOutlined" tone="cyan" load={loadVitals}>
        {(list) =>
          list.length === 0 ? (
            <Empty>Lần khám này chưa đo sinh hiệu.</Empty>
          ) : (
            <View style={styles.rows}>
              {list.map((vital) => (
                <PartRow key={vital.id} title={formatMoment(vital.measuredAt) || 'Lần đo'} meta={vitalsLine(vital)} />
              ))}
            </View>
          )
        }
      </LoadedPart>

      <LoadedPart title="Tổn thương" icon="PictureOutlined" tone="warning" load={loadLesions}>
        {(list) =>
          list.length === 0 ? (
            <Empty>Bác sĩ chưa ghi tổn thương ở lần khám này.</Empty>
          ) : (
            <View style={styles.rows}>
              {list.map((lesion) => (
                <PartRow key={lesion.id} title={lesion.title} meta={lesion.meta} />
              ))}
            </View>
          )
        }
      </LoadedPart>

      <LoadedPart title="Cận lâm sàng" icon="ExperimentOutlined" tone="success" load={loadLabs}>
        {(labs) => <SectionView groups={labGroups(type)} data={labs} emptyText="Chưa có kết quả xét nghiệm." />}
      </LoadedPart>

      {/* Only a chronic (MAN) exam has stimulation tests. */}
      {type === 'MAN' ? (
        <LoadedPart title="Test kích thích" icon="FieldTimeOutlined" load={loadStimulation}>
          {(stimulation) =>
            stimulation.session == null && stimulation.results.length === 0 ? (
              <Empty>Lần khám này chưa làm test kích thích.</Empty>
            ) : (
              <View style={styles.rows}>
                <SectionView groups={STIMULATION_SESSION_GROUPS} data={stimulation.session} emptyText="" />
                {stimulation.results.map((result) => (
                  <PartRow key={result.id} title={result.title} meta={result.meta} />
                ))}
              </View>
            )
          }
        </LoadedPart>
      ) : null}
    </>
  );
}

/**
 * P13, one exam of the patient's record (task 6.7), read only: who examined where and when, the doctor's conclusion and
 * advice, then the clinical findings, vital signs, lesions, lab results and (MAN) stimulation tests, each read on its own.
 * The prescriptions belong to the record: the row at the end opens P14.
 */
export default function MyExamScreen() {
  const router = useRouter();
  const { id = '', examId = '' } = useLocalSearchParams<{ id: string; examId: string }>();
  const load = useCallback(() => getExam(examId), [examId]);
  const { state, reload } = useLoad(load);
  const exam = state.kind === 'ready' ? state.data : undefined;
  const subtitle = [recordCode(id), exam?.recordType ? RECORD_TYPE_LABEL[exam.recordType] : undefined].filter(Boolean).join(' · ');

  return (
    <AuthBackground>
      <ScreenHeader title={exam ? examTitle(exam) : 'Phiên khám'} />
      <ScrollView contentContainerStyle={styles.content}>
        {subtitle ? (
          <ThemedText themeColor="inkTertiary" style={styles.subtitle}>
            {subtitle}
          </ThemedText>
        ) : null}
        {state.kind === 'loading' ? <ActivityIndicator color={Colors.primary} size="large" accessibilityLabel="Đang tải phiên khám" /> : null}
        {state.kind === 'error' ? <LoadError title="Không tải được phiên khám" error={state.error} onRetry={reload} /> : null}
        {exam ? (
          <>
            {/* Task 7.5: no label when the backend sends no status. */}
            {exam.status ? (
              <StatusBadge label={EXAM_STATUS_LABEL[exam.status]} tone={exam.status === 'completed' ? 'success' : 'info'} />
            ) : null}
            {exam.status === 'draft' ? <Empty>Bác sĩ chưa hoàn tất phiên khám này, nội dung còn có thể thay đổi.</Empty> : null}

            <PartCard title="Lần khám" icon="CalendarOutlined" tone="primary">
              <InfoRows
                rows={[
                  { label: 'Ngày khám', value: formatDay(exam.date) },
                  { label: 'Bác sĩ', value: exam.doctorName ? `BS. ${exam.doctorName}` : null },
                  { label: 'Phòng khám', value: exam.clinicName },
                  { label: 'Loại phiên khám', value: exam.sessionType },
                  { label: 'Sốt', value: yesNo(exam.hasFever) },
                  { label: 'Nhiệt độ', value: exam.hasFever && exam.temperature != null ? `${exam.temperature} °C` : null },
                  { label: 'Đã lấy mẫu huyết thanh', value: yesNo(exam.serumCollected) },
                ]}
              />
            </PartCard>

            <PartCard title="Kết luận và dặn dò" icon="FileTextOutlined" tone="success">
              {exam.summary || exam.instructions || exam.nextPlan || exam.followUpDate ? (
                <InfoRows
                  rows={[
                    { label: 'Tóm tắt lần khám', value: exam.summary },
                    { label: 'Dặn dò', value: exam.instructions },
                    { label: 'Kế hoạch lần sau', value: exam.nextPlan },
                    { label: 'Hẹn tái khám', value: formatDay(exam.followUpDate) },
                  ]}
                />
              ) : (
                <Empty>Bác sĩ chưa ghi kết luận cho lần khám này.</Empty>
              )}
            </PartCard>

            {takesPreVisitReport(exam) ? <PreVisitReportEntry recordId={id} exam={exam} /> : null}

            <ExamScoresCard examId={exam.id} recordType={exam.recordType} />

            <ExamParts recordId={id} exam={exam} />

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Xem đơn thuốc của hồ sơ"
              onPress={() => router.push(Routes.patient.myPrescriptions(id))}
              style={({ pressed }) => [styles.link, pressed && styles.pressed]}>
              <AntIcon name="MedicineBoxOutlined" size={18} color={Colors.primary} />
              <ThemedText style={styles.linkLabel}>Xem đơn thuốc</ThemedText>
              <AntIcon name="RightOutlined" size={14} color={Colors.textSecondary} />
            </Pressable>
          </>
        ) : null}
      </ScrollView>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 16,
    paddingHorizontal: 20,
    paddingTop: 4,
    paddingBottom: 32,
  },
  subtitle: {
    fontSize: 13,
    lineHeight: 18,
  },
  rows: {
    gap: 10,
  },
  note: {
    fontSize: 14,
    lineHeight: 22,
  },
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 52,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: Colors.primarySoft,
  },
  linkLabel: {
    flex: 1,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  pressed: {
    opacity: 0.85,
  },
});
