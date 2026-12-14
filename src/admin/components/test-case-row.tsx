import { StyleSheet, View } from 'react-native';

import type { RuleTestResult } from '@/admin/api/rules';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

type TestCaseRowProps = {
  index: number;
  result: RuleTestResult;
};

/**
 * One sample case of AD-42. The state is an icon and a word ("Khớp" / "Không khớp"), not only a colour. A case that does not
 * match carries its note under it.
 */
export function TestCaseRow({ index, result }: TestCaseRowProps) {
  const status = result.match ? 'Khớp' : 'Không khớp';
  const note = result.mismatchNote ? ` ${result.mismatchNote}` : '';

  return (
    <View
      accessible
      accessibilityLabel={`Ca ${index}, ${result.name}, ${status}. Mong đợi ${result.expected}, kết quả ${result.actual}.${note}`}
      style={styles.card}>
      <View style={styles.head}>
        <AntIcon
          name={result.match ? 'CheckCircleFilled' : 'CloseCircleFilled'}
          size={16}
          color={result.match ? Colors.chartGreen : Colors.error}
        />
        <ThemedText style={styles.name}>{`Ca ${index} · ${result.name}`}</ThemedText>
        <ThemedText themeColor={result.match ? 'inkSecondary' : 'error'} style={styles.status}>
          {status}
        </ThemedText>
      </View>
      <View style={styles.values}>
        <ThemedText themeColor="inkSecondary" style={styles.value}>
          {'Mong đợi: '}
          <ThemedText style={styles.strong}>{result.expected}</ThemedText>
        </ThemedText>
        <ThemedText themeColor="inkSecondary" style={styles.value}>
          {'Kết quả: '}
          <ThemedText style={styles.strong}>{result.actual}</ThemedText>
        </ThemedText>
      </View>
      {result.mismatchNote ? (
        <View style={styles.note}>
          <AntIcon name="WarningFilled" size={14} color={Colors.warning} />
          <ThemedText style={styles.noteText}>{result.mismatchNote}</ThemedText>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  // Design: white card, 14 radius, 1 px border, padding 12 14, gap 6.
  card: {
    gap: 6,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  name: {
    flex: 1,
    fontSize: 14,
    fontWeight: 600,
  },
  status: {
    fontSize: 12,
    fontWeight: 600,
  },
  values: {
    flexDirection: 'row',
    gap: 16,
    paddingLeft: 24,
  },
  value: {
    fontSize: 13,
  },
  strong: {
    fontSize: 13,
    fontWeight: 600,
  },
  note: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    marginLeft: 24,
    padding: 8,
    borderRadius: 8,
    backgroundColor: Colors.warningSoft,
  },
  noteText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
  },
});
