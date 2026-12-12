import { StyleSheet, View } from 'react-native';

import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

type CheckRowProps = {
  state: 'pass' | 'fail';
  label: string;
};

/** One automatic check of AD-63: a green tick or a red cross, and the label. The state is also said in words. */
export function CheckRow({ state, label }: CheckRowProps) {
  const pass = state === 'pass';

  return (
    <View accessible accessibilityLabel={`${pass ? 'Đạt' : 'Không đạt'}: ${label}`} style={styles.row}>
      <AntIcon name={pass ? 'CheckCircleFilled' : 'CloseCircleFilled'} size={16} color={pass ? Colors.success : Colors.error} />
      <ThemedText style={styles.label}>{label}</ThemedText>
      {pass ? null : (
        // Needs designer sign-off: "Không đạt" is the agent's wording (the design draws only passing checks).
        <ThemedText themeColor="error" style={styles.fail}>
          Không đạt
        </ThemedText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // Design: gap 10, items centred, 14 px text.
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  label: {
    flex: 1,
    fontSize: 14,
    lineHeight: 21,
  },
  fail: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 600,
  },
});
