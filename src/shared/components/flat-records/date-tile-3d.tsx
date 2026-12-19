import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { RP, useLoop } from '@/shared/components/flat-records/record-palette';
import { ThemedText } from '@/shared/components/themed-text';

// The newest visit has an orange month strip (dark text), the older ones a purple one (white text).
const LOOK = {
  latest: { strip: RP.orange, stripText: RP.ink, dark: RP.orangeShade },
  older: { strip: RP.purple, stripText: '#FFFFFF', dark: RP.purpleShade },
} as const;

export const TILE_WIDTH = 56;
export const TILE_HEIGHT = 64;

type DateTile3DProps = {
  /** 'YYYY-MM-DD' (a longer ISO time is cut to its day). */
  date: string;
  latest: boolean;
  /** Each tile starts its float at another moment: `phase` × 500 ms. */
  phase?: number;
};

/** Month and day of a 'YYYY-MM-DD' day, or undefined when it is not one. */
function dayParts(date: string): { month: number; day: number } | undefined {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(date);
  return match ? { month: Number(match[2]), day: Number(match[3]) } : undefined;
}

/**
 * The date of a visit as a small tilted desk calendar (56 × 64): a month strip ("TH 12") over the day number, two rings
 * above it and a hard 4 px edge under it. It floats 5 px (3.4 s) over a flat ellipse that shrinks and fades as it rises;
 * the rings float with it. Decorative: the card's own label carries the date.
 */
export function DateTile3D({ date, latest, phase = 0 }: DateTile3DProps) {
  const look = LOOK[latest ? 'latest' : 'older'];
  const parts = dayParts(date);
  const rise = useLoop(3400, phase * 500);

  const floating = useAnimatedStyle(() => ({ transform: [{ translateY: -5 * rise.value }] }));
  const ground = useAnimatedStyle(() => ({
    opacity: 1 - 0.45 * rise.value,
    transform: [{ scaleX: 1 - 0.25 * rise.value }],
  }));

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={styles.box}>
      <Animated.View style={[styles.ground, ground]} />
      <Animated.View style={[styles.float, floating]}>
        <View style={styles.scene}>
          <View style={[styles.edge, { backgroundColor: look.dark }]} />
          <View style={[styles.body, { borderColor: look.dark }]}>
            <View style={[styles.strip, { backgroundColor: look.strip }]}>
              <ThemedText style={[styles.month, { color: look.stripText }]}>{parts ? `TH ${parts.month}` : 'TH'}</ThemedText>
            </View>
            <ThemedText style={[styles.day, { color: RP.ink }]}>{parts ? parts.day : '--'}</ThemedText>
          </View>
          <View style={[styles.ring, styles.ringLeft, { backgroundColor: look.dark }]} />
          <View style={[styles.ring, styles.ringRight, { backgroundColor: look.dark }]} />
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    width: TILE_WIDTH,
    height: TILE_HEIGHT + 10,
    alignItems: 'center',
  },
  float: {
    ...StyleSheet.absoluteFill,
    top: 5,
  },
  scene: {
    width: TILE_WIDTH,
    height: TILE_HEIGHT - 4,
    transform: [{ perspective: 320 }, { rotateX: '10deg' }, { rotateY: '-16deg' }],
  },
  ground: {
    position: 'absolute',
    bottom: 0,
    width: 40,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(31,29,61,0.2)',
  },
  // The hard 4 px under the tile.
  edge: {
    position: 'absolute',
    left: 0,
    top: 4,
    width: TILE_WIDTH,
    height: TILE_HEIGHT - 8,
    borderRadius: 12,
  },
  body: {
    width: TILE_WIDTH,
    height: TILE_HEIGHT - 8,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderRadius: 12,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  strip: {
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
    height: 18,
  },
  month: {
    fontSize: 10,
    lineHeight: 14,
    fontWeight: 700,
    letterSpacing: 0.6,
  },
  day: {
    fontSize: 22,
    lineHeight: 30,
    fontWeight: 800,
  },
  ring: {
    position: 'absolute',
    top: -5,
    width: 5,
    height: 10,
    borderRadius: 2.5,
  },
  ringLeft: { left: 12 },
  ringRight: { right: 12 },
});
