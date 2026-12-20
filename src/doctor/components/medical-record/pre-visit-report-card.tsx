import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import type { ExamSummary } from '@/doctor/api/exams';
import { getPreviousVisitReport, type PreviousReport } from '@/doctor/api/pre-visit-report';
import { LoadError } from '@/doctor/components/medical-record/load-error';
import { formatDateTime } from '@/doctor/components/worklist/format';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

type State = { kind: 'loading' } | { kind: 'ready'; previous?: PreviousReport } | { kind: 'error'; error: unknown };

function Line({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.line}>
      <ThemedText themeColor="inkTertiary" style={styles.label}>
        {label}
      </ThemedText>
      <ThemedText style={styles.value}>{value}</ThemedText>
    </View>
  );
}

/**
 * D6: what the patient wrote before this visit, read only: the report they sent for the exam just before it, in the same
 * chronic (MAN) record. No card for a CAP record or for its first exam; a patient who sent none gets one line saying so.
 */
export function PreVisitReportCard({ exam }: { exam: ExamSummary }) {
  const [state, setState] = useState<State>({ kind: 'loading' });
  // Primitives, so a save on the screen (a new exam object with the same ids) does not load the report again.
  const { recordId, visitNumber } = exam;
  const applies = exam.recordType === 'MAN';

  const load = useCallback(() => {
    if (!applies) {
      return undefined;
    }
    let active = true;
    getPreviousVisitReport(recordId, visitNumber)
      .then((previous) => active && setState({ kind: 'ready', previous }))
      .catch((error: unknown) => active && setState({ kind: 'error', error }));
    return () => {
      active = false;
    };
  }, [applies, recordId, visitNumber]);

  useEffect(() => load(), [load]);

  if (!applies) {
    return null;
  }
  if (state.kind === 'loading') {
    return <ActivityIndicator color={Colors.primary} accessibilityLabel="Đang tải báo cáo trước tái khám" />;
  }
  if (state.kind === 'error') {
    return (
      <LoadError
        title="Không tải được báo cáo trước tái khám"
        error={state.error}
        onRetry={() => {
          setState({ kind: 'loading' });
          load();
        }}
      />
    );
  }
  // The first exam has no exam before it.
  if (!state.previous) {
    return null;
  }
  if (state.previous.kind === 'none') {
    return (
      <View style={styles.card}>
        <ThemedText accessibilityRole="header" style={styles.title}>
          Báo cáo trước tái khám
        </ThemedText>
        <ThemedText themeColor="inkSecondary" style={styles.value}>
          Bệnh nhân chưa gửi báo cáo trước tái khám.
        </ThemedText>
      </View>
    );
  }

  const { report } = state.previous;
  const sent = formatDateTime(report.sentAt);
  return (
    <View style={styles.card}>
      <ThemedText accessibilityRole="header" style={styles.title}>
        Báo cáo trước tái khám
      </ThemedText>
      {sent ? (
        <ThemedText themeColor="inkTertiary" style={styles.label}>
          Bệnh nhân gửi lúc {sent}
        </ThemedText>
      ) : null}
      {report.question ? (
        <View style={styles.question} accessibilityLabel={`Câu hỏi cho bác sĩ: ${report.question}`}>
          <ThemedText themeColor="warning" style={styles.questionKicker}>
            Câu hỏi cho bác sĩ
          </ThemedText>
          <ThemedText style={styles.questionText}>{report.question}</ThemedText>
        </View>
      ) : null}
      {report.adherence ? <Line label="Dùng thuốc" value={report.adherence} /> : null}
      {report.reasons.length > 0 || report.otherReason ? (
        <Line label="Lý do" value={[...report.reasons, report.otherReason].filter(Boolean).join(', ')} />
      ) : null}
      {report.hasSideEffects != null ? (
        <Line
          label="Tác dụng phụ"
          value={report.hasSideEffects ? report.sideEffects || 'Có (chưa mô tả)' : 'Không'}
        />
      ) : null}
      {report.response ? <Line label="Đáp ứng điều trị" value={report.response} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 10,
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
  },
  title: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: 700,
  },
  line: {
    gap: 1,
  },
  label: {
    fontSize: 12,
    lineHeight: 18,
  },
  value: {
    fontSize: 15,
    lineHeight: 22,
  },
  // The question stands out: it is the part the doctor has to answer.
  question: {
    gap: 2,
    padding: 12,
    borderRadius: 14,
    backgroundColor: Colors.warningSoft,
  },
  questionKicker: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 700,
  },
  questionText: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
});
