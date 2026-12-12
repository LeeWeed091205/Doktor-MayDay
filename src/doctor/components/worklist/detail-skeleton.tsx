import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Colors } from '@/shared/constants/theme';

/** Grey blocks drawn behind the BS-12 and BS-13 overlays in the design. Decoration only. */
export function DetailSkeleton() {
  const insets = useSafeAreaInsets();
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.root, { paddingTop: insets.top + 16 }]}>
      <View style={styles.title} />
      <View style={styles.card} />
      <View style={styles.block} />
      <View style={styles.tall} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    gap: 16,
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  title: {
    width: '50%',
    height: 28,
    borderRadius: 6,
    backgroundColor: Colors.fillTertiary,
  },
  card: {
    height: 96,
    borderRadius: 16,
    backgroundColor: Colors.fillTertiary,
  },
  block: {
    height: 88,
    borderRadius: 12,
    backgroundColor: Colors.fillQuaternary,
  },
  tall: {
    height: 200,
    borderRadius: 12,
    backgroundColor: Colors.fillQuaternary,
  },
});
