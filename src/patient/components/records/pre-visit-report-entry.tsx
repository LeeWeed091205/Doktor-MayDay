import { useRouter } from 'expo-router';
import { useCallback } from 'react';
import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';

import { listExams, type ExamDetail } from '@/doctor/api/exams';
import { formatDay, formatMoment } from '@/doctor/components/medical-record/dates';
import { LoadError } from '@/doctor/components/medical-record/load-error';
import { PartCard } from '@/doctor/components/medical-record/part-card';
import { getMyPreVisitReport, type MyPreVisitReport } from '@/patient/api/pre-visit-report';
import { useLoad } from '@/patient/logic/use-load';
import { Routes } from '@/routes';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

/** Only a completed chronic (MAN) exam with a follow-up date takes a pre-visit report. */
export function takesPreVisitReport(exam: ExamDetail): boolean {
  return exam.recordType === 'MAN' && exam.status === 'completed' && exam.followUpDate != null;
}

function statusLine(report: MyPreVisitReport): { text: string; action: string } {
  if (report.kind === 'none') {
    return { text: 'Bạn chưa gửi báo cáo cho buổi tái khám này.', action: 'Làm báo cáo' };
  }
  const when = report.sentAt ? ` lúc ${formatMoment(report.sentAt)}` : '';
  if (report.locked) {
    return { text: `Đã gửi${when}. Bác sĩ đã mở phiên tái khám nên không sửa được nữa.`, action: 'Xem báo cáo' };
  }
  return { text: `Đã gửi${when}. Bạn vẫn sửa được cho tới buổi tái khám.`, action: 'Xem và sửa báo cáo' };
}

/**
 * The report of the exam, or undefined when there is nothing to offer: nothing was sent and the doctor has already opened a
 * later exam, so the backend would refuse it (1005).
 */
async function loadEntry(recordId: string, examId: string, visit: number | null): Promise<MyPreVisitReport | undefined> {
  const [report, exams] = await Promise.all([getMyPreVisitReport(examId), listExams(recordId)]);
  const hasLater = visit != null && exams.some((other) => other.visitNumber != null && other.visitNumber > visit);
  return report.kind === 'none' && hasLater ? undefined : report;
}

/** Task 7.4: the card of P13, after "Kết luận và dặn dò", that opens the pre-visit report of this exam. */
export function PreVisitReportEntry({ recordId, exam }: { recordId: string; exam: ExamDetail }) {
  const router = useRouter();
  const examId = exam.id;
  const visit = exam.visitNumber;
  const load = useCallback(() => loadEntry(recordId, examId, visit), [recordId, examId, visit]);
  const { state, reload } = useLoad(load);
  const line = state.kind === 'ready' && state.data ? statusLine(state.data) : undefined;

  if (state.kind === 'ready' && !state.data) {
    return null;
  }

  return (
    <PartCard title="Báo cáo trước tái khám" icon="FileDoneOutlined" tone="primary">
      <ThemedText themeColor="inkTertiary" style={styles.note}>
        {`Hẹn tái khám ngày ${formatDay(exam.followUpDate)}. Cho bác sĩ biết bạn dùng thuốc thế nào và đã đỡ chưa.`}
      </ThemedText>
      {state.kind === 'loading' ? <ActivityIndicator color={Colors.primary} accessibilityLabel="Đang tải báo cáo trước tái khám" /> : null}
      {state.kind === 'error' ? <LoadError title="Không tải được báo cáo" error={state.error} onRetry={reload} /> : null}
      {line ? (
        <>
          <ThemedText style={styles.note}>{line.text}</ThemedText>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={line.action}
            onPress={() => router.push(Routes.patient.myPreVisitReport(recordId, examId))}
            style={({ pressed }) => [styles.link, pressed && styles.pressed]}>
            <ThemedText style={styles.linkLabel}>{line.action}</ThemedText>
            <AntIcon name="RightOutlined" size={14} color={Colors.primary} />
          </Pressable>
        </>
      ) : null}
    </PartCard>
  );
}

const styles = StyleSheet.create({
  note: {
    fontSize: 14,
    lineHeight: 22,
  },
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 48,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: Colors.primarySoft,
  },
  linkLabel: {
    flex: 1,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
    color: Colors.primary,
  },
  pressed: {
    opacity: 0.85,
  },
});
