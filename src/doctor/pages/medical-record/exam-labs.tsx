import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet } from 'react-native';

import { getLabResults, labGroups, saveLabResults } from '@/doctor/api/exam-orders';
import type { ExamDetail } from '@/doctor/api/exams';
import type { RecordSection } from '@/doctor/api/medical-records';
import { formatMoment, parseMomentInput } from '@/doctor/components/medical-record/dates';
import { ExamPartFrame } from '@/doctor/components/medical-record/exam-part-frame';
import { LoadError } from '@/doctor/components/medical-record/load-error';
import { SectionForm } from '@/doctor/components/medical-record/section-form';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

type LoadState = { kind: 'loading' } | { kind: 'error'; error: unknown } | { kind: 'ready'; data: RecordSection | null };

/** The form shows the time as "DD/MM/YYYY HH:mm", not as the backend's ISO moment. */
function forForm(data: RecordSection | null): RecordSection | null {
  if (!data || typeof data.performed_at !== 'string') return data;
  return { ...data, performed_at: formatMoment(data.performed_at) };
}

function LabsPart({ exam, recordId }: { exam: ExamDetail; recordId: string }) {
  const [state, setState] = useState<LoadState>({ kind: 'loading' });

  const load = useCallback(() => {
    let active = true;
    getLabResults(exam.id)
      .then((data) => active && setState({ kind: 'ready', data }))
      .catch((error: unknown) => active && setState({ kind: 'error', error }));
    return () => {
      active = false;
    };
  }, [exam.id]);

  useEffect(() => load(), [load]);

  if (state.kind === 'loading') return <ActivityIndicator color={Colors.primary} accessibilityLabel="Đang tải cận lâm sàng" />;
  if (state.kind === 'error') {
    return (
      <LoadError
        title="Không tải được cận lâm sàng"
        error={state.error}
        onRetry={() => {
          setState({ kind: 'loading' });
          load();
        }}
      />
    );
  }

  return (
    <>
      <ThemedText themeColor="inkSecondary" style={styles.note}>
        Nhập kết quả xét nghiệm của lần khám này. Mỗi lần lưu thay toàn bộ kết quả: ô để trống sẽ được lưu là trống.
      </ThemedText>
      <SectionForm
        groups={labGroups(exam.recordType)}
        data={forForm(state.data)}
        readOnly={false}
        onSave={async (body) => forForm(await saveLabResults(recordId, exam.id, body, parseMomentInput)) ?? body}
      />
    </>
  );
}

/** D6e "Cận lâm sàng" (task 3.7): the lab results of the exam, CAP or MAN fields by the record's type. */
export default function ExamLabsScreen() {
  return <ExamPartFrame title="Cận lâm sàng">{(exam, { recordId }) => <LabsPart exam={exam} recordId={recordId} />}</ExamPartFrame>;
}

const styles = StyleSheet.create({
  note: {
    fontSize: 14,
    lineHeight: 22,
  },
});
