import { StyleSheet, View } from 'react-native';

import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

type CsvErrorRowProps = {
  line: number;
  message: string;
};

/** A row under "DÒNG LỖI" in AD-29: the red "Dòng n" chip (with an icon, so it is not colour only) and the reason. */
export function CsvErrorRow({ line, message }: CsvErrorRowProps) {
  return (
    <View accessible accessibilityLabel={`Dòng ${line}: ${message}`} style={styles.row}>
      <View style={styles.chip}>
        <AntIcon name="CloseCircleFilled" size={12} color={Colors.error} />
        <ThemedText style={styles.chipText}>{`Dòng ${line}`}</ThemedText>
      </View>
      <ThemedText style={styles.message}>{message}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  // Design: gap 12, min height 48, a 1 px line under each row.
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 48,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSecondary,
  },
  // Design: min width 44, height 26, radius 6, red text on the soft red fill. The icon is the agent's addition.
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    minWidth: 44,
    height: 26,
    paddingHorizontal: 6,
    borderRadius: 6,
    backgroundColor: Colors.errorSoft,
  },
  chipText: {
    color: Colors.error,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 600,
  },
  message: {
    flex: 1,
    fontSize: 14,
    lineHeight: 22,
    fontWeight: 400,
  },
});
