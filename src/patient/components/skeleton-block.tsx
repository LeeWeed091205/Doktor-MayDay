import { StyleSheet, View } from 'react-native';

import { Colors } from '@/shared/constants/theme';

/** The grey placeholder rows of BN-71: a square tile and two bars of different length, twice. */
export function SkeletonRows() {
  return (
    <View accessibilityLabel="Đang tải" accessibilityRole="progressbar" style={styles.list}>
      {[0, 1].map((row) => (
        <View key={row} style={styles.row}>
          <View style={styles.tile} />
          <View style={styles.bars}>
            <View style={styles.long} />
            <View style={styles.short} />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  tile: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: Colors.fillTertiary,
  },
  bars: {
    flex: 1,
    gap: 6,
  },
  long: {
    height: 12,
    width: '70%',
    borderRadius: 6,
    backgroundColor: Colors.fillTertiary,
  },
  short: {
    height: 10,
    width: '45%',
    borderRadius: 5,
    backgroundColor: Colors.fillQuaternary,
  },
});
