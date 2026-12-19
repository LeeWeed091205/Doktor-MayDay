import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { RP, useLoop, type RecordTone } from '@/shared/components/flat-records/record-palette';

// --fm: front cover, --fd: back cover and hard shadow, --fb: badge. A purple card has a purple folder with an orange badge
// and the other way round.
const COLORS: Record<RecordTone, { fm: string; fd: string; fb: string }> = {
  purple: { fm: '#5B3FD9', fd: RP.purpleDeep, fb: RP.orange },
  orange: { fm: RP.orange, fd: RP.orangeShade, fb: RP.purple },
  grey: { fm: '#6F6C85', fd: RP.greyText, fb: RP.purple },
};

export const FOLDER_WIDTH = 74;
export const FOLDER_HEIGHT = 66;

/**
 * A little 3D stack of folders for the top right corner of a record card, built from plain views (no image): a tilted
 * scene with a back cover, two sheets, a front cover left ajar and a square badge with a white cross. It floats 8 px
 * (3.6 s) over a flat ellipse that shrinks and fades as it rises, and the badge bobs 3 px (2.2 s) out of step.
 * React Native has no `translateZ`, so the depth of the layers is drawn with offsets and the hard 4 px edge under the cover.
 */
export function Folder3D({ tone }: { tone: RecordTone }) {
  const { fm, fd, fb } = COLORS[tone];
  const rise = useLoop(3600);
  const bob = useLoop(2200, 500);

  const floating = useAnimatedStyle(() => ({ transform: [{ translateY: -8 * rise.value }] }));
  const ground = useAnimatedStyle(() => ({
    opacity: 1 - 0.45 * rise.value,
    transform: [{ scaleX: 1 - 0.22 * rise.value }],
  }));
  const badge = useAnimatedStyle(() => ({ transform: [{ translateY: -3 * bob.value }] }));

  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={styles.box}>
      <Animated.View style={[styles.ground, ground]} />
      <Animated.View style={[styles.float, floating]}>
        <View style={styles.scene}>
          <View style={[styles.ear, { backgroundColor: fd }]} />
          <View style={[styles.back, { backgroundColor: fd }]} />
          <View style={[styles.sheet, styles.sheetLeft]}>
            <View style={styles.line} />
            <View style={[styles.line, styles.lineShort]} />
          </View>
          <View style={[styles.sheet, styles.sheetRight]}>
            <View style={styles.line} />
            <View style={[styles.line, styles.lineShort]} />
          </View>
          <View style={[styles.edge, { backgroundColor: fd }]} />
          <View style={[styles.front, { backgroundColor: fm }]}>
            <View style={styles.highlight} />
          </View>
          <Animated.View style={[styles.badge, { backgroundColor: fb }, badge]}>
            <View style={styles.crossH} />
            <View style={styles.crossV} />
          </Animated.View>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    width: FOLDER_WIDTH,
    height: FOLDER_HEIGHT,
  },
  float: {
    ...StyleSheet.absoluteFill,
  },
  // The scene is tilted as a whole; every layer then sits in the same tilted plane.
  scene: {
    width: FOLDER_WIDTH,
    height: 58,
    transform: [{ perspective: 420 }, { rotateX: '18deg' }, { rotateY: '-26deg' }, { rotateZ: '4deg' }],
  },
  ground: {
    position: 'absolute',
    left: 10,
    bottom: 0,
    width: 54,
    height: 7,
    borderRadius: 4,
    backgroundColor: 'rgba(31,29,61,0.22)',
  },
  ear: {
    position: 'absolute',
    left: 24,
    top: 0,
    width: 22,
    height: 8,
    borderRadius: 4,
  },
  back: {
    position: 'absolute',
    left: 14,
    top: 4,
    width: 52,
    height: 44,
    borderRadius: 6,
  },
  sheet: {
    position: 'absolute',
    top: 6,
    width: 36,
    height: 34,
    gap: 4,
    paddingTop: 8,
    paddingHorizontal: 6,
    borderRadius: 3,
    backgroundColor: '#FFFFFF',
  },
  sheetLeft: {
    left: 20,
    transform: [{ rotate: '-5deg' }],
  },
  sheetRight: {
    left: 28,
    top: 4,
    transform: [{ rotate: '7deg' }],
    backgroundColor: '#F4F1FF',
  },
  line: {
    height: 2,
    borderRadius: 1,
    backgroundColor: '#D6D0F2',
  },
  lineShort: {
    width: '60%',
  },
  // The hard 4 px edge under the front cover.
  edge: {
    position: 'absolute',
    left: 4,
    top: 22,
    width: 56,
    height: 36,
    borderRadius: 8,
  },
  front: {
    position: 'absolute',
    left: 4,
    top: 18,
    width: 56,
    height: 36,
    borderRadius: 8,
    transformOrigin: 'bottom',
    transform: [{ rotateX: '-12deg' }],
  },
  highlight: {
    marginTop: 8,
    marginLeft: 7,
    width: 20,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.92)',
  },
  badge: {
    position: 'absolute',
    left: 50,
    top: 32,
    width: 22,
    height: 22,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  crossH: {
    position: 'absolute',
    width: 12,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: '#FFFFFF',
  },
  crossV: {
    position: 'absolute',
    width: 3,
    height: 12,
    borderRadius: 1.5,
    backgroundColor: '#FFFFFF',
  },
});
