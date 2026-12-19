import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { listExams, type ExamSummary } from '@/doctor/api/exams';
import { isRecordClosed, recordCode, type MedicalRecordDetail } from '@/doctor/api/medical-records';
import { CreateVisitButton } from '@/doctor/components/medical-record/create-visit-button';
import { formatDay } from '@/doctor/components/medical-record/dates';
import { LoadError } from '@/doctor/components/medical-record/load-error';
import { TabEmpty } from '@/doctor/components/medical-record/tab-empty';
import { VisitTimeline } from '@/doctor/components/medical-record/visit-card';
import { Routes } from '@/routes';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

type ExamsTabProps = {
  record: MedicalRecordDetail;
};

type LoadState = { kind: 'loading' } | { kind: 'ready'; exams: ExamSummary[] } | { kind: 'error'; error: unknown };

/** "Lần 2 · 14/12/2026": the visit number and the day of an exam. */
export function examTitle(exam: Pick<ExamSummary, 'visitNumber' | 'date'>): string {
  return [exam.visitNumber != null ? `Lần ${exam.visitNumber}` : 'Phiên khám', formatDay(exam.date)].filter(Boolean).join(' · ');
}

/**
 * D5, the "Phiên khám" tab of D3 (task 3.5): the exams of the record by visit number, and "Tạo phiên khám". A row opens
 * the exam (D6). D3 reloads the record on every focus, which reloads this list too.
 */
export function ExamsTab({ record }: ExamsTabProps) {
  const router = useRouter();
  const [state, setState] = useState<LoadState>({ kind: 'loading' });
  const closed = isRecordClosed(record.status);

  const load = useCallback(() => {
    let active = true;
    listExams(record.id)
      .then((exams) => active && setState({ kind: 'ready', exams }))
      .catch((error: unknown) => active && setState({ kind: 'error', error }));
    return () => {
      active = false;
    };
    // `record` changes on every reload of D3, e.g. back from a new exam.
  }, [record]);

  useEffect(() => load(), [load]);

  return (
    <View style={styles.tab}>
      {closed ? (
        <ThemedText themeColor="inkSecondary" style={styles.note}>
          Hồ sơ đã đóng: không tạo được phiên khám mới.
        </ThemedText>
      ) : (
        <CreateVisitButton onPress={() => router.push(Routes.doctor.newExam(record.id))} />
      )}

      {state.kind === 'loading' ? (
        <ActivityIndicator color={Colors.primary} accessibilityLabel="Đang tải phiên khám" />
      ) : null}
      {state.kind === 'error' ? (
        <LoadError
          title="Không tải được phiên khám"
          error={state.error}
          onRetry={() => {
            setState({ kind: 'loading' });
            load();
          }}
        />
      ) : null}
      {state.kind === 'ready' && state.exams.length === 0 ? (
        <TabEmpty icon="CalendarOutlined" title="Chưa có phiên khám" text={`Hồ sơ ${recordCode(record.id)} chưa có lần khám nào.`} />
      ) : null}
      {state.kind === 'ready' && state.exams.length > 0 ? (
        <VisitTimeline exams={state.exams} onOpen={(exam) => router.push(Routes.doctor.exam(record.id, exam.id))} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  tab: {
    gap: 18,
  },
  note: {
    fontSize: 14,
    lineHeight: 22,
  },
});
