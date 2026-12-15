import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { listExams, type ExamSummary } from '@/doctor/api/exams';
import { isRecordClosed, recordCode, type MedicalRecordDetail } from '@/doctor/api/medical-records';
import { formatDay } from '@/doctor/components/medical-record/dates';
import { LoadError } from '@/doctor/components/medical-record/load-error';
import { TabEmpty } from '@/doctor/components/medical-record/tab-empty';
import { Routes } from '@/routes';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { Colors } from '@/shared/constants/theme';

type ExamsTabProps = {
  record: MedicalRecordDetail;
};

type LoadState = { kind: 'loading' } | { kind: 'ready'; exams: ExamSummary[] } | { kind: 'error'; error: unknown };

/** "Lần 2 · 14/12/2026": the visit number and the day of an exam. */
export function examTitle(exam: Pick<ExamSummary, 'visitNumber' | 'date'>): string {
  return [exam.visitNumber != null ? `Lần ${exam.visitNumber}` : 'Phiên khám', formatDay(exam.date)].filter(Boolean).join(' · ');
}

function ExamRow({ exam, onPress }: { exam: ExamSummary; onPress: () => void }) {
  const meta = [exam.clinicName, exam.doctorName ? `BS. ${exam.doctorName}` : ''].filter(Boolean).join(' · ');
  const title = examTitle(exam);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[title, exam.sessionType, meta].filter(Boolean).join('. ')}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}>
      <View style={styles.tile}>
        <AntIcon name="CalendarOutlined" size={20} color={Colors.tagCyanText} />
      </View>
      <View style={styles.rowText}>
        <ThemedText style={styles.rowTitle}>{title}</ThemedText>
        {exam.sessionType ? (
          <ThemedText themeColor="primary" style={styles.rowMeta}>
            {exam.sessionType}
          </ThemedText>
        ) : null}
        {meta ? (
          <ThemedText themeColor="inkSecondary" style={styles.rowMeta}>
            {meta}
          </ThemedText>
        ) : null}
      </View>
      <AntIcon name="RightOutlined" size={14} color={Colors.inkTertiary} />
    </Pressable>
  );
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
        <Button label="Tạo phiên khám" shape="pill" onPress={() => router.push(Routes.doctor.newExam(record.id))} />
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
      {state.kind === 'ready'
        ? state.exams.map((exam) => (
            <ExamRow key={exam.id} exam={exam} onPress={() => router.push(Routes.doctor.exam(record.id, exam.id))} />
          ))
        : null}
    </View>
  );
}

const styles = StyleSheet.create({
  tab: {
    gap: 12,
  },
  note: {
    fontSize: 14,
    lineHeight: 22,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 72,
    paddingVertical: 14,
    paddingHorizontal: 16,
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
  rowPressed: {
    opacity: 0.7,
  },
  tile: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.tagCyanBg,
  },
  rowText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  rowTitle: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  rowMeta: {
    fontSize: 13,
    lineHeight: 20,
  },
});
