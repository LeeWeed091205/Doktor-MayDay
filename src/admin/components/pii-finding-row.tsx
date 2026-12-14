import { StyleSheet, View } from 'react-native';

import type { PiiFinding } from '@/admin/api/export';
import { MONO_FONT } from '@/admin/components/detail-field';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

/** One place where PII was found (AD-64): "field · record" in monospace and the kind of finding in red. */
export function PiiFindingRow({ finding }: { finding: PiiFinding }) {
  return (
    <View accessible accessibilityLabel={`${finding.field}, ${finding.recordRef}. ${finding.kindLabel}`} style={styles.row}>
      <AntIcon name="WarningFilled" size={14} color={Colors.error} />
      <View style={styles.text}>
        <ThemedText style={styles.place}>{`${finding.field} · ${finding.recordRef}`}</ThemedText>
        <ThemedText themeColor="error" style={styles.kind}>
          {finding.kindLabel}
        </ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Design: gap 2, padding 6 0, a 1 px line above each row. The icon is the plan's, the design has none.
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: Colors.borderSecondary,
  },
  text: {
    flex: 1,
    gap: 2,
  },
  place: {
    fontFamily: MONO_FONT,
    fontSize: 12,
    lineHeight: 18,
  },
  kind: {
    fontSize: 13,
    lineHeight: 19,
  },
});
