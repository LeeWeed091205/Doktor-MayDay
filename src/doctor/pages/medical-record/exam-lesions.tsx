import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { listWhealCharacteristics } from '@/doctor/api/catalogs';
import {
  addLesionDetail,
  deleteLesionDetail,
  lesionGroups,
  listLesionDetails,
  updateLesionDetail,
  type LesionDetail,
} from '@/doctor/api/exam-findings';
import type { ExamDetail } from '@/doctor/api/exams';
import type { RecordSection } from '@/doctor/api/medical-records';
import type { ChoiceOption } from '@/doctor/api/record-sections';
import { formatMoment, parseMomentInput } from '@/doctor/components/medical-record/dates';
import { ExamPartFrame } from '@/doctor/components/medical-record/exam-part-frame';
import { LoadError } from '@/doctor/components/medical-record/load-error';
import { PartHint } from '@/doctor/components/medical-record/part-card';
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
  | { kind: 'ready'; details: LesionDetail[]; characteristics: ChoiceOption[] };

/** What the form is open for: a new detail, or one of the list. */
type Editing = { kind: 'new' } | { kind: 'edit'; detail: LesionDetail } | undefined;

/** The form shows a MAN time as "DD/MM/YYYY HH:mm", not as the backend's ISO moment. */
function formData(detail: LesionDetail): RecordSection {
  const measuredAt = detail.data.measured_at;
  return typeof measuredAt === 'string' ? { ...detail.data, measured_at: formatMoment(measuredAt) } : detail.data;
}

async function loadLesions(exam: ExamDetail): Promise<{ details: LesionDetail[]; characteristics: ChoiceOption[] }> {
  const [details, characteristics] = await Promise.all([
    listLesionDetails(exam.id, exam.recordType),
    // Only MAN details have a wheal characteristic; without the list the choice is left out of the form.
    exam.recordType === 'MAN' ? listWhealCharacteristics().catch(() => []) : Promise.resolve([]),
  ]);
  return { details, characteristics: characteristics.map((item) => ({ value: item.id, label: item.name })) };
}

function LesionsPart({ exam }: { exam: ExamDetail }) {
  const [state, setState] = useState<LoadState>({ kind: 'loading' });
  const [editing, setEditing] = useState<Editing>();
  const [deleteError, setDeleteError] = useState<string>();

  const load = useCallback(() => {
    let active = true;
    loadLesions(exam)
      .then((data) => active && setState({ kind: 'ready', ...data }))
      .catch((error: unknown) => active && setState({ kind: 'error', error }));
    return () => {
      active = false;
    };
  }, [exam]);

  useEffect(() => load(), [load]);

  function confirmDelete(detail: LesionDetail) {
    showAlert('Xoá tổn thương?', `"${detail.title}" sẽ bị xoá khỏi phiên khám.`, [
      { text: 'Huỷ', style: 'cancel' },
      {
        text: 'Xoá',
        style: 'destructive',
        onPress: () => {
          setDeleteError(undefined);
          deleteLesionDetail(detail)
            .then(() => {
              setEditing(undefined);
              load();
            })
            .catch((error: unknown) =>
              setDeleteError(error instanceof ApiError ? error.message : 'Không xoá được. Thử lại.'),
            );
        },
      },
    ]);
  }

  if (state.kind === 'loading') {
    return <ActivityIndicator color={Colors.primary} accessibilityLabel="Đang tải tổn thương" />;
  }
  if (state.kind === 'error') {
    return (
      <LoadError
        title="Không tải được tổn thương"
        error={state.error}
        onRetry={() => {
          setState({ kind: 'loading' });
          load();
        }}
      />
    );
  }

  const groups = lesionGroups(exam.recordType, state.characteristics);

  async function save(body: Record<string, unknown>): Promise<RecordSection> {
    if (editing?.kind === 'edit') {
      await updateLesionDetail(editing.detail, body, parseMomentInput);
    } else {
      await addLesionDetail(exam.id, body, parseMomentInput);
    }
    setEditing(undefined);
    load();
    return body;
  }

  return (
    <>
      {state.details.length === 0 ? (
        <PartHint>Phiên khám chưa ghi tổn thương nào.</PartHint>
      ) : null}
      {state.details.map((detail) => {
        const open = editing?.kind === 'edit' && editing.detail.id === detail.id;
        return (
          <View key={`${detail.type}-${detail.id}`} style={styles.card}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: open }}
              accessibilityLabel={`${detail.title}. ${detail.meta}`}
              onPress={() => {
                setDeleteError(undefined);
                setEditing(open ? undefined : { kind: 'edit', detail });
              }}
              style={styles.cardHead}>
              <View style={styles.cardText}>
                <ThemedText style={styles.cardTitle}>{detail.title}</ThemedText>
                {detail.meta ? (
                  <ThemedText themeColor="inkSecondary" style={styles.cardMeta}>
                    {detail.meta}
                  </ThemedText>
                ) : null}
              </View>
              <AntIcon name={open ? 'UpOutlined' : 'EditOutlined'} size={16} color={Colors.primary} />
            </Pressable>
            {open ? (
              <View style={styles.cardBody}>
                <SectionForm groups={groups} data={formData(detail)} readOnly={false} onSave={save} />
                {deleteError ? (
                  <ThemedText themeColor="error" style={styles.note}>
                    {deleteError}
                  </ThemedText>
                ) : null}
                <Button label="Xoá tổn thương" shape="pill" variant="destructive" onPress={() => confirmDelete(detail)} />
              </View>
            ) : null}
          </View>
        );
      })}

      {editing?.kind === 'new' ? (
        <View style={styles.card}>
          <ThemedText accessibilityRole="header" style={styles.cardTitle}>
            Tổn thương mới
          </ThemedText>
          <SectionForm groups={groups} data={null} readOnly={false} onSave={save} />
          <Button label="Huỷ" shape="pill" variant="secondary" onPress={() => setEditing(undefined)} />
        </View>
      ) : (
        <Button label="Thêm tổn thương" shape="pill" onPress={() => setEditing({ kind: 'new' })} />
      )}
    </>
  );
}

/**
 * D6c "Chi tiết tổn thương" (task 3.6): the lesions noted in the exam. CAP and MAN details have different fields (MAN
 * picks a wheal characteristic); a card opens to edit or delete it.
 */
export default function ExamLesionsScreen() {
  return <ExamPartFrame title="Chi tiết tổn thương">{(exam) => <LesionsPart exam={exam} />}</ExamPartFrame>;
}

const styles = StyleSheet.create({
  note: {
    fontSize: 14,
    lineHeight: 22,
  },
  card: {
    gap: 12,
    padding: 14,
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
