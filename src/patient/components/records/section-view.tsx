import { StyleSheet, View } from 'react-native';

import type { RecordSection } from '@/doctor/api/medical-records';
import { DURATION_UNITS, shownKeys, toDraft, unitKey, type SectionField, type SectionGroup } from '@/doctor/api/record-sections';
import { formatDay, formatMoment } from '@/doctor/components/medical-record/dates';
import { ThemedText } from '@/shared/components/themed-text';

/** A field's value as the patient reads it, or '' when it is empty (the row is then hidden). */
function valueText(field: SectionField, value: string, unit: string): string {
  if (value === '') return '';
  switch (field.kind) {
    case 'flag':
      return value === 'true' ? 'Có' : '';
    case 'bool':
      return value === 'true' ? 'Có' : 'Không';
    case 'choice':
      return field.options?.find((option) => option.value === value)?.label ?? value;
    case 'duration':
      return `${value} ${DURATION_UNITS.find((option) => option.value === unit)?.label ?? ''}`.trim();
    default:
      // A moment or a day the backend sends in a text field (lab time, lesion time): shown in the phone's time.
      if (/^\d{4}-\d{2}-\d{2}T/.test(value)) return formatMoment(value) || value;
      if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return formatDay(value) || value;
      return value;
  }
}

/** The doctor's label without the typing hint of the form: "Thời điểm thực hiện (25/12/2026 08:30)" -> "Thời điểm thực hiện". */
function viewLabel(label: string): string {
  return label.replace(/\s*\(\d{1,2}\/\d{1,2}\/\d{4}[^)]*\)$/, '');
}

type SectionViewProps = {
  /** The doctor's field list of the part (src/doctor/api/record-sections.ts, exam-findings.ts, exam-orders.ts). */
  groups: SectionGroup[];
  data: RecordSection | null;
  /** Shown when no field has a value. */
  emptyText?: string;
};

/**
 * One part of a record or an exam, read only: the label and value of every field the doctor filled in, by group. A ticked
 * finding shows as its label alone; an empty field, a finding left unticked and a group with nothing in it are hidden.
 */
export function SectionView({ groups, data, emptyText = 'Bác sĩ chưa ghi phần này.' }: SectionViewProps) {
  const draft = toDraft(groups, data);
  const shown = shownKeys(groups, draft);

  const blocks = groups
    .map((group, index) => {
      const fields = group.fields.filter((field) => shown.has(field.key));
      const flags = fields.filter((field) => field.kind === 'flag' && draft[field.key] === 'true').map((field) => field.label);
      const rows = fields
        .filter((field) => field.kind !== 'flag')
        .map((field) => ({ field, text: valueText(field, draft[field.key] ?? '', draft[unitKey(field.key)] ?? '') }))
        .filter((row) => row.text !== '');
      if (flags.length === 0 && rows.length === 0) return null;
      return (
        <View key={group.title ?? index} style={styles.group}>
          {group.title ? <ThemedText style={styles.groupTitle}>{group.title}</ThemedText> : null}
          {flags.length > 0 ? (
            <ThemedText themeColor="inkSecondary" style={styles.value}>
              {flags.join(' · ')}
            </ThemedText>
          ) : null}
          {rows.map(({ field, text }) => (
            <View key={field.key} style={styles.row}>
              <ThemedText themeColor="inkTertiary" style={styles.label}>
                {viewLabel(field.label)}
              </ThemedText>
              <ThemedText style={styles.value}>{text}</ThemedText>
            </View>
          ))}
        </View>
      );
    })
    .filter((block) => block !== null);

  if (blocks.length === 0) {
    return (
      <ThemedText themeColor="inkTertiary" style={styles.value}>
        {emptyText}
      </ThemedText>
    );
  }
  return <View style={styles.list}>{blocks}</View>;
}

const styles = StyleSheet.create({
  list: {
    gap: 16,
  },
  group: {
    gap: 8,
  },
  groupTitle: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 700,
  },
  row: {
    gap: 2,
  },
  label: {
    fontSize: 13,
    lineHeight: 18,
  },
  value: {
    fontSize: 15,
    lineHeight: 22,
  },
});
