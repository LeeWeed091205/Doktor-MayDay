import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { ACTIVITY_GROUPS, PROMS_GROUPS } from '@/doctor/api/exam-orders';
import type { RecordSection, RecordType } from '@/doctor/api/medical-records';
import type { SectionGroup } from '@/doctor/api/record-sections';
import { formatMoment } from '@/doctor/components/medical-record/dates';
import { getExamScores, type ExamScores } from '@/patient/api/exam-scores';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

type ExamScoresCardProps = {
  examId: string;
  recordType: RecordType | null | undefined;
};

type LoadState = { kind: 'loading' } | { kind: 'error' } | { kind: 'ready'; scores: ExamScores };

type Row = { label: string; value: string };

/** The doctor's labels end with the range or a hint for typing ("UCT (0–16)"); a patient only reads the score. */
function plain(label: string): string {
  return label.replace(/\s*\([^)]*\)\s*$/, '');
}

/** The rows of a part that have a value: an empty one is hidden. The labels and ranges are the doctor's (D6d). */
function rowsOf(groups: SectionGroup[], data: RecordSection): { title?: string; rows: Row[] }[] {
  return groups
    .map((group) => ({
      title: group.title ? plain(group.title) : undefined,
      rows: group.fields.flatMap((field): Row[] => {
        const value = data[field.read];
        if (value === null || value === undefined || value === '') return [];
        return [{ label: plain(field.label), value: field.kind === 'bool' ? (value ? 'Có' : 'Không') : String(value).replace('.', ',') }];
      }),
    }))
    .filter((group) => group.rows.length > 0);
}

function Part({ title, groups, data, groupTitles = true }: { title: string; groups: SectionGroup[]; data: RecordSection | null; groupTitles?: boolean }) {
  const parts = data ? rowsOf(groups, data) : [];
  if (parts.length === 0) return null;
  const by = typeof data?.assessor_name === 'string' ? data.assessor_name : '';
  const at = formatMoment(typeof data?.assessed_at === 'string' ? data.assessed_at : typeof data?.updated_at === 'string' ? data.updated_at : null);
  const byLine = [by ? `Bác sĩ ${by}` : '', at].filter(Boolean).join(' · ');

  return (
    <View style={styles.part}>
      <ThemedText accessibilityRole="header" style={styles.partTitle}>
        {title}
      </ThemedText>
      {byLine ? (
        <ThemedText themeColor="textSecondary" style={styles.by}>
          {byLine}
        </ThemedText>
      ) : null}
      {parts.map((group, index) => (
        <View key={group.title ?? index} style={styles.group}>
          {groupTitles && group.title ? (
            <ThemedText themeColor="textSecondary" style={styles.groupTitle}>
              {group.title}
            </ThemedText>
          ) : null}
          {group.rows.map((row) => (
            <View key={row.label} style={styles.row} accessible accessibilityLabel={`${row.label}: ${row.value}`}>
              <ThemedText style={styles.rowLabel}>{row.label}</ThemedText>
              <ThemedText style={styles.rowValue}>{row.value}</ThemedText>
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

/**
 * P13, 6.15: the disease-activity scores (HSS7, ISS7, UAS7) and the PROMs (UCT, AECT, DLQI, CU-Q2oL) of one exam, read only.
 * A CAP record has none, so nothing is drawn; while the doctor has entered none, one sentence says so.
 */
export function ExamScoresCard({ examId, recordType }: ExamScoresCardProps) {
  const [state, setState] = useState<LoadState>({ kind: 'loading' });
  const isChronic = recordType === 'MAN';

  useEffect(() => {
    if (!isChronic) return;
    let active = true;
    getExamScores(examId, recordType)
      .then((scores) => active && setState({ kind: 'ready', scores }))
      .catch(() => active && setState({ kind: 'error' }));
    return () => {
      active = false;
    };
  }, [examId, recordType, isChronic]);

  if (!isChronic) return null;
  if (state.kind === 'loading') return <ActivityIndicator color={Colors.primary} accessibilityLabel="Đang tải điểm của lần khám" />;
  if (state.kind === 'error') {
    return (
      <View style={styles.card}>
        <ThemedText themeColor="textSecondary" style={styles.note}>
          Không tải được điểm của lần khám này. Kiểm tra kết nối rồi mở lại.
        </ThemedText>
      </View>
    );
  }

  const { activity, proms } = state.scores;
  const hasAny = (activity !== null && rowsOf(ACTIVITY_GROUPS, activity).length > 0) || (proms !== null && rowsOf(PROMS_GROUPS, proms).length > 0);
  if (!hasAny) {
    return (
      <View style={styles.card}>
        <ThemedText themeColor="textSecondary" style={styles.note}>
          Bác sĩ chưa nhập điểm cho lần khám này.
        </ThemedText>
      </View>
    );
  }

  return (
    <View style={styles.card}>
      <Part title="Mức độ hoạt động bệnh (UAS7)" groups={ACTIVITY_GROUPS} data={activity} />
      <Part title="PROMs" groups={PROMS_GROUPS} data={proms} groupTitles={false} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 16,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
  },
  part: {
    gap: 8,
  },
  partTitle: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: 700,
  },
  by: {
    fontSize: 13,
    lineHeight: 19,
  },
  group: {
    gap: 4,
  },
  groupTitle: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: 600,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
    paddingVertical: 4,
  },
  rowLabel: {
    flex: 1,
    fontSize: 15,
    lineHeight: 22,
  },
  rowValue: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 700,
  },
  note: {
    fontSize: 14,
    lineHeight: 20,
  },
});
