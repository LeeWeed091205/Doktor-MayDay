import { StyleSheet, View } from 'react-native';

import { AntIcon } from '@/shared/components/icons/ant-icon';
import { BnToggle } from '@/patient/components/bn-toggle';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';
import type { AnswerValue, Question, QuestionOption } from '@/patient/logic/record/types';

const TRI_STATE: QuestionOption[] = [
  { value: 'yes', label: 'Có' },
  { value: 'no', label: 'Không' },
  { value: 'unknown', label: 'Không rõ' },
];

type TriStateTableProps = {
  question: Question;
  value: AnswerValue | undefined;
  onChange: (value: AnswerValue) => void;
};

/** The stored answers of the table, one value per row id. */
function asAnswers(value: AnswerValue | undefined): Record<string, string> {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, string>) : {};
}

/**
 * BN-B7: one Có / Không / Không rõ per row. A row that the intake already answered (`prefill`) shows that answer as chosen and
 * the green "Đã lấy từ Bước 3" line; the answer is stored with the first change of any row, together with the other prefilled ones.
 */
export function TriStateTable({ question, value, onChange }: TriStateTableProps) {
  const rows = question.rows ?? [];
  const stored = asAnswers(value);
  const shown: Record<string, string> = {};
  for (const row of rows) {
    const current = stored[row.id] ?? row.prefill?.();
    if (current) {
      shown[row.id] = current;
    }
  }

  return (
    <View style={styles.table}>
      {rows.map((row) => {
        const source = typeof row.fromStep3 === 'function' ? row.fromStep3() : row.fromStep3;
        return (
          <View key={row.id} style={styles.row}>
            <ThemedText style={styles.label}>{row.label}</ThemedText>
            <BnToggle
              accessibilityLabel={row.label}
              options={TRI_STATE}
              value={shown[row.id] as 'yes' | 'no' | 'unknown' | undefined}
              minHeight={44}
              onChange={(next) => onChange({ ...shown, [row.id]: next })}
            />
            {source ? (
              <View style={styles.source}>
                <AntIcon name="SyncOutlined" size={12} color={Colors.success} />
                <ThemedText themeColor="success" style={styles.sourceText}>
                  {source}
                </ThemedText>
              </View>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  table: {
    gap: 12,
  },
  row: {
    gap: 8,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSecondary,
  },
  label: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 500,
  },
  source: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sourceText: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 600,
  },
});
