import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator } from 'react-native';

import { ACTIVITY_GROUPS, PROMS_GROUPS, getActivity, getProms, saveActivity, saveProms } from '@/doctor/api/exam-orders';
import type { ExamDetail } from '@/doctor/api/exams';
import type { RecordSection } from '@/doctor/api/medical-records';
import { ExamPartFrame } from '@/doctor/components/medical-record/exam-part-frame';
import { LoadError } from '@/doctor/components/medical-record/load-error';
import { PartCard, PartHint } from '@/doctor/components/medical-record/part-card';
import { SectionForm } from '@/doctor/components/medical-record/section-form';
import { Colors } from '@/shared/constants/theme';

type Saved = { activity: RecordSection | null; proms: RecordSection | null };
type LoadState = { kind: 'loading' } | { kind: 'error'; error: unknown } | { kind: 'ready'; data: Saved };

function ActivityPart({ exam }: { exam: ExamDetail }) {
  const [state, setState] = useState<LoadState>({ kind: 'loading' });

  const load = useCallback(() => {
    let active = true;
    Promise.all([getActivity(exam.id), getProms(exam.id)])
      .then(([activity, proms]) => active && setState({ kind: 'ready', data: { activity, proms } }))
      .catch((error: unknown) => active && setState({ kind: 'error', error }));
    return () => {
      active = false;
    };
  }, [exam.id]);

  useEffect(() => (exam.recordType === 'MAN' ? load() : undefined), [exam.recordType, load]);

  if (exam.recordType !== 'MAN') {
    return <PartHint>Mức độ hoạt động và PROMs chỉ áp dụng cho phiên khám của hồ sơ mày đay mạn tính.</PartHint>;
  }
  if (state.kind === 'loading') return <ActivityIndicator color={Colors.primary} accessibilityLabel="Đang tải mức độ hoạt động" />;
  if (state.kind === 'error') {
    return (
      <LoadError
        title="Không tải được mức độ hoạt động"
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
      <PartHint>Nhập điểm của lần khám này. Mỗi lần lưu thay toàn bộ điểm của phần đó: ô để trống sẽ được lưu là trống.</PartHint>
      <PartCard title="Mức độ hoạt động bệnh (UAS7)" icon="LineChartOutlined" tone="purple">
        <SectionForm
          groups={ACTIVITY_GROUPS}
          data={state.data.activity}
          readOnly={false}
          onSave={async (body) => await saveActivity(exam.id, body)}
        />
      </PartCard>
      <PartCard title="PROMs" icon="FileTextOutlined" tone="primary">
        <SectionForm
          groups={PROMS_GROUPS}
          data={state.data.proms}
          readOnly={false}
          onSave={async (body) => await saveProms(exam.id, body)}
        />
      </PartCard>
    </>
  );
}

/** D6d "Mức độ hoạt động (PROMs)" (task 3.7): the UAS7 activity scores and the PROMs of a chronic exam. */
export default function ExamActivityScreen() {
  return <ExamPartFrame title="Mức độ hoạt động">{(exam) => <ActivityPart exam={exam} />}</ExamPartFrame>;
}
