import { StyleSheet, View } from 'react-native';

import { Colors } from '@/shared/constants/theme';

type SkeletonBackdropProps = {
  /** 'form' sits behind BS-04b, 'worklist' behind BS-05. */
  variant: 'form' | 'worklist';
};

/** Grey placeholder blocks shown under the dark mask. Decoration only, hidden from screen readers. */
export function SkeletonBackdrop({ variant }: SkeletonBackdropProps) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={styles.column}>
      {variant === 'form' ? (
        <>
          <View style={[styles.block, { height: 180, borderRadius: 16 }]} />
          <View style={[styles.block, { height: 56, borderRadius: 12 }]} />
          <View style={[styles.block, { height: 56, borderRadius: 12 }]} />
        </>
      ) : (
        <>
          <View style={styles.headRow}>
            <View style={styles.avatar} />
            <View style={styles.lines}>
              <View style={[styles.line, { height: 12, width: '40%' }]} />
              <View style={[styles.line, { height: 16, width: '65%' }]} />
            </View>
          </View>
          <View style={[styles.strong, { height: 150, borderRadius: 20 }]} />
          <View style={[styles.block, { height: 96, borderRadius: 16 }]} />
          <View style={[styles.block, { height: 96, borderRadius: 16 }]} />
          <View style={[styles.block, { height: 96, borderRadius: 16 }]} />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  column: {
    flex: 1,
    paddingVertical: 16,
    paddingHorizontal: 24,
    gap: 16,
  },
  block: {
    backgroundColor: Colors.fillQuaternary,
  },
  strong: {
    backgroundColor: Colors.fillTertiary,
  },
  headRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.fillTertiary,
  },
  lines: {
    flex: 1,
    gap: 8,
  },
  line: {
    borderRadius: 6,
    backgroundColor: Colors.fillTertiary,
  },
});
