import { useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from 'react-native';

import { getExam, type ExamDetail } from '@/doctor/api/exams';
import { recordCode, RECORD_TYPE_LABEL } from '@/doctor/api/medical-records';
import { ExamSheet } from '@/doctor/components/medical-record/exam-sheet';
import { LoadError } from '@/doctor/components/medical-record/load-error';
import { examTitle } from '@/doctor/components/medical-record/tabs/exams-tab';
import { PatientHeader } from '@/doctor/components/patients/patient-header';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { Colors } from '@/shared/constants/theme';

type LoadState = { kind: 'loading' } | { kind: 'error'; error: unknown } | { kind: 'ready'; exam: ExamDetail };

type ExamPartFrameProps = {
  /** "Khám lâm sàng", "Sinh tồn"... */
  title: string;
  /** The body of the part, once the exam is loaded. `recordId` and `examId` come from the route. */
  children: (exam: ExamDetail, ids: { recordId: string; examId: string }) => ReactNode;
};

/**
 * The frame of a part of an exam (D6a–D6g, `/medical-record/[id]/exams/[examId]/<part>`): the header with the visit and
 * the record, the exam loaded once (its type decides the CAP or MAN fields), the load error with "Thử lại", and a scroll
 * view that keeps clear of the keyboard.
 */
export function ExamPartFrame({ title, children }: ExamPartFrameProps) {
  const { id = '', examId = '' } = useLocalSearchParams<{ id: string; examId: string }>();
  const [state, setState] = useState<LoadState>({ kind: 'loading' });

  const load = useCallback(() => {
    let active = true;
    getExam(examId)
      .then((exam) => active && setState({ kind: 'ready', exam }))
      .catch((error: unknown) => active && setState({ kind: 'error', error }));
    return () => {
      active = false;
    };
  }, [examId]);

  useEffect(() => load(), [load]);

  const exam = state.kind === 'ready' ? state.exam : undefined;
  const subtitle = [
    exam ? examTitle(exam) : undefined,
    recordCode(id),
    exam?.recordType ? RECORD_TYPE_LABEL[exam.recordType] : undefined,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <AuthBackground>
      <PatientHeader title={title} subtitle={subtitle} />
      <ExamSheet>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            {state.kind === 'loading' ? (
              <ActivityIndicator color={Colors.primary} size="large" accessibilityLabel="Đang tải phiên khám" />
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
            {exam ? children(exam, { recordId: id, examId }) : null}
          </ScrollView>
        </KeyboardAvoidingView>
      </ExamSheet>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    gap: 16,
    padding: 20,
    paddingBottom: 32,
  },
});
