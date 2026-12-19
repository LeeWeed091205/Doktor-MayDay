import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { listTestTypes } from '@/doctor/api/catalogs';
import {
  addStimulationResult,
  deleteStimulationResult,
  getStimulation,
  saveStimulationSession,
  STIMULATION_SESSION_GROUPS,
  stimulationResultGroups,
  updateStimulationResult,
  type Stimulation,
  type StimulationResult,
} from '@/doctor/api/exam-orders';
import type { ExamDetail } from '@/doctor/api/exams';
import type { RecordSection } from '@/doctor/api/medical-records';
import type { ChoiceOption } from '@/doctor/api/record-sections';
import { ExamPartFrame } from '@/doctor/components/medical-record/exam-part-frame';
import { LoadError } from '@/doctor/components/medical-record/load-error';
import { PartCard } from '@/doctor/components/medical-record/part-card';
import { SectionForm } from '@/doctor/components/medical-record/section-form';
import { ApiError } from '@/shared/api/client';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { showAlert } from '@/shared/components/ui/dialog';
import { Colors } from '@/shared/constants/theme';

type LoadState =
  | { kind: 'loading' }
  | { kind: 'error'; error: unknown }
  | { kind: 'ready'; stimulation: Stimulation; testTypes: ChoiceOption[] };

type Editing = { kind: 'new' } | { kind: 'edit'; result: StimulationResult } | undefined;

async function loadAll(recordId: string, examId: string) {
  const [stimulation, types] = await Promise.all([getStimulation(recordId, examId), listTestTypes()]);
  return { stimulation, testTypes: types.map((type) => ({ value: type.id, label: type.name })) };
}

function StimulationPart({ exam, recordId }: { exam: ExamDetail; recordId: string }) {
  const [state, setState] = useState<LoadState>({ kind: 'loading' });
  const [editing, setEditing] = useState<Editing>();
  const [deleteError, setDeleteError] = useState<string>();

  const load = useCallback(() => {
    let active = true;
    loadAll(recordId, exam.id)
      .then((data) => active && setState({ kind: 'ready', ...data }))
      .catch((error: unknown) => active && setState({ kind: 'error', error }));
    return () => {
      active = false;
    };
  }, [recordId, exam.id]);

  useEffect(() => load(), [load]);

  if (state.kind === 'loading') return <ActivityIndicator color={Colors.primary} accessibilityLabel="Đang tải test kích thích" />;
  if (state.kind === 'error') {
    return (
      <LoadError
        title="Không tải được test kích thích"
        error={state.error}
        onRetry={() => {
          setState({ kind: 'loading' });
          load();
        }}
      />
    );
  }

  const { session, results } = state.stimulation;
  const resultGroups = stimulationResultGroups(state.testTypes);

  async function saveResult(body: Record<string, unknown>): Promise<RecordSection> {
    if (editing?.kind === 'edit') await updateStimulationResult(editing.result.id, body);
    else await addStimulationResult(recordId, exam.id, body);
    setEditing(undefined);
    load();
    return body;
  }

  function confirmDelete(result: StimulationResult) {
    showAlert('Xoá kết quả?', `Kết quả "${result.title}" sẽ bị xoá.`, [
      { text: 'Huỷ', style: 'cancel' },
      {
        text: 'Xoá',
        style: 'destructive',
        onPress: () => {
          setDeleteError(undefined);
          deleteStimulationResult(result.id)
            .then(() => {
              setEditing(undefined);
              load();
            })
            .catch((error: unknown) => setDeleteError(error instanceof ApiError ? error.message : 'Không xoá được. Thử lại.'));
        },
      },
    ]);
  }

  return (
    <>
      <PartCard title="Ngừng thuốc trước test" icon="BulbFilled" tone="warning">
        <SectionForm
          groups={STIMULATION_SESSION_GROUPS}
          data={session}
          readOnly={false}
          onSave={async (body) => {
            const saved = await saveStimulationSession(recordId, exam.id, body);
            // The first save creates the session: results can be added from now on.
            if (!session) load();
            return saved;
          }}
        />
      </PartCard>

      <PartCard
        title="Kết quả từng nghiệm pháp"
        icon="ExperimentOutlined"
        tone="purple"
        meta={results.length > 0 ? `${results.length} kết quả` : undefined}>
        {!session ? (
          <ThemedText themeColor="inkSecondary" style={styles.note}>
            Lưu phần ngừng thuốc trước test ở trên rồi mới thêm kết quả.
          </ThemedText>
        ) : null}
        {session && results.length === 0 ? (
          <ThemedText themeColor="inkSecondary" style={styles.note}>
            Chưa có kết quả nào.
          </ThemedText>
        ) : null}
        {results.map((result) => {
          const open = editing?.kind === 'edit' && editing.result.id === result.id;
          return (
            <View key={result.id} style={styles.card}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: open }}
                accessibilityLabel={`${result.title}. ${result.meta}`}
                onPress={() => {
                  setDeleteError(undefined);
                  setEditing(open ? undefined : { kind: 'edit', result });
                }}
                style={styles.cardHead}>
                <View style={styles.cardText}>
                  <ThemedText style={styles.cardTitle}>{result.title}</ThemedText>
                  {result.meta ? (
                    <ThemedText themeColor="inkSecondary" style={styles.cardMeta}>
                      {result.meta}
                    </ThemedText>
                  ) : null}
                </View>
                <AntIcon name={open ? 'UpOutlined' : 'EditOutlined'} size={16} color={Colors.primary} />
              </Pressable>
              {open ? (
                <View style={styles.cardBody}>
                  <SectionForm groups={resultGroups} data={result.data} readOnly={false} onSave={saveResult} />
                  {deleteError ? (
                    <ThemedText themeColor="error" style={styles.note}>
                      {deleteError}
                    </ThemedText>
                  ) : null}
                  <Button label="Xoá kết quả" shape="pill" variant="destructive" onPress={() => confirmDelete(result)} />
                </View>
              ) : null}
            </View>
          );
        })}
        {session && editing?.kind === 'new' ? (
          <View style={styles.card}>
            <ThemedText accessibilityRole="header" style={styles.cardTitle}>
              Kết quả mới
            </ThemedText>
            <SectionForm groups={resultGroups} data={null} readOnly={false} onSave={saveResult} />
            <Button label="Huỷ" shape="pill" variant="secondary" onPress={() => setEditing(undefined)} />
          </View>
        ) : null}
        {session && editing?.kind !== 'new' ? (
          state.testTypes.length > 0 ? (
            <Button label="Thêm kết quả" shape="pill" onPress={() => setEditing({ kind: 'new' })} />
          ) : (
            <ThemedText themeColor="inkSecondary" style={styles.note}>
              Danh mục nghiệm pháp đang trống: nhờ quản trị thêm loại nghiệm pháp.
            </ThemedText>
          )
        ) : null}
      </PartCard>
    </>
  );
}

/**
 * D6f "Test kích thích" (task 3.7): only for MAN records. First the medicines stopped before the test (the session), then
 * the result of each test, which open to edit or delete.
 */
export default function ExamStimulationScreen() {
  return (
    <ExamPartFrame title="Test kích thích">
      {(exam, { recordId }) =>
        exam.recordType === 'MAN' ? (
          <StimulationPart exam={exam} recordId={recordId} />
        ) : (
          <ThemedText themeColor="inkSecondary" style={styles.note}>
            Test kích thích chỉ có ở hồ sơ mày đay mạn (MAN).
          </ThemedText>
        )
      }
    </ExamPartFrame>
  );
}

const styles = StyleSheet.create({
  note: {
    fontSize: 14,
    lineHeight: 22,
  },
  card: {
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: Colors.primarySoft,
  },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 44,
  },
  cardText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  cardTitle: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  cardMeta: {
    fontSize: 13,
    lineHeight: 20,
  },
  cardBody: {
    gap: 12,
  },
});
