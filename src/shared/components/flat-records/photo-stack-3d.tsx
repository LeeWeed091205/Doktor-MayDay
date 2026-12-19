import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { RP, useLoop } from '@/shared/components/flat-records/record-palette';

type Tone = 'purple' | 'orange';

// Each little picture: a pale sky, mountains in its own colour and a sun in the other one.
const ART: Record<Tone, { sky: string; hill: string; sun: string; edge: string }> = {
  purple: { sky: RP.purpleSoft, hill: RP.purple, sun: RP.orange, edge: RP.purpleShade },
  orange: { sky: RP.orangeSoft, hill: RP.orange, sun: RP.purple, edge: RP.orangeShade },
};

/** A flat landscape drawn in a frame of `width` × `height`. */
function PhotoArt({ tone, width, height }: { tone: Tone; width: number; height: number }) {
  const art = ART[tone];
  return (
    <Svg width={width} height={height} viewBox="0 0 44 38" preserveAspectRatio="none">
      <Rect width={44} height={38} fill={art.sky} />
      <Circle cx={33} cy={11} r={4.5} fill={art.sun} />
      <Path d="M0 38 L0 27 L11 15 L20 26 L27 19 L44 33 L44 38 Z" fill={art.hill} />
      <Path d="M0 38 L0 32 L8 27 L16 33 L22 29 L44 38 Z" fill={art.edge} opacity={0.35} />
    </Svg>
  );
}

type Frame = {
  tone: Tone;
  width: number;
  height: number;
  radius: number;
  border: number;
  shadow: number;
  rotate: string;
  left: number;
  top: number;
};

function PhotoFrame({ frame }: { frame: Frame }) {
  const art = ART[frame.tone];
  return (
    <View
      style={[
        styles.frame,
        {
          left: frame.left,
          top: frame.top,
          width: frame.width,
          height: frame.height,
          borderRadius: frame.radius,
          borderWidth: frame.border,
          borderColor: art.edge,
          transform: [{ rotate: frame.rotate }],
        },
      ]}>
      <PhotoArt tone={frame.tone} width={frame.width - frame.border * 2} height={frame.height - frame.border * 2} />
    </View>
  );
}

/** The hard edge under a frame: the same frame, in its dark colour, `shadow` px lower (a shadow with no blur). */
function FrameEdge({ frame }: { frame: Frame }) {
  return (
    <View
      style={[
        styles.frame,
        {
          left: frame.left,
          top: frame.top + frame.shadow,
          width: frame.width,
          height: frame.height,
          borderRadius: frame.radius,
          backgroundColor: ART[frame.tone].edge,
          transform: [{ rotate: frame.rotate }],
        },
      ]}
    />
  );
}

type PhotoStack3DProps = {
  /** 'small' is the 64 × 58 picture of the upload card; 'large' the 150 × 118 one of the empty state. */
  size: 'small' | 'large';
};

const LAYOUT = {
  small: {
    box: { width: 64, height: 58 },
    rise: [6, 8],
    period: 3400,
    purple: { tone: 'purple', width: 44, height: 38, radius: 7, border: 1.5, shadow: 3, rotate: '-10deg', left: 2, top: 10 },
    orange: { tone: 'orange', width: 44, height: 38, radius: 7, border: 1.5, shadow: 3, rotate: '8deg', left: 18, top: 3 },
  },
  large: {
    box: { width: 150, height: 118 },
    rise: [6, 9],
    period: 3800,
    purple: { tone: 'purple', width: 86, height: 70, radius: 12, border: 2, shadow: 5, rotate: '-8deg', left: 8, top: 26 },
    orange: { tone: 'orange', width: 86, height: 70, radius: 12, border: 2, shadow: 5, rotate: '6deg', left: 52, top: 10 },
  },
} as const;

/**
 * Two flat landscape photos, one purple (tilted left) and one orange (tilted right), piled and offset. They float 6–9 px
 * (3.4 s small, 3.8 s large), the second one 0.8 s behind, over a flat ellipse that shrinks and fades as they rise. The
 * large one has a purple square with a white plus in the lower right corner that bobs 3 px. Decorative.
 */
export function PhotoStack3D({ size }: PhotoStack3DProps) {
  const look = LAYOUT[size];
  const first = useLoop(look.period);
  const second = useLoop(look.period, 800);
  const bob = useLoop(2200, 400);

  const firstStyle = useAnimatedStyle(() => ({ transform: [{ translateY: -look.rise[0] * first.value }] }));
  const secondStyle = useAnimatedStyle(() => ({ transform: [{ translateY: -look.rise[1] * second.value }] }));
  const ground = useAnimatedStyle(() => ({
    opacity: 1 - 0.45 * first.value,
    transform: [{ scaleX: 1 - 0.24 * first.value }],
  }));
  const badge = useAnimatedStyle(() => ({ transform: [{ translateY: -3 * bob.value }] }));

  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={look.box}>
      <Animated.View style={[styles.ground, size === 'large' ? styles.groundLarge : styles.groundSmall, ground]} />
      {/* The wrappers carry the float; the frames inside them keep their tilt, which is not animated. */}
      <Animated.View style={[StyleSheet.absoluteFill, firstStyle]}>
        <FrameEdge frame={look.purple} />
        <PhotoFrame frame={look.purple} />
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, secondStyle]}>
        <FrameEdge frame={look.orange} />
        <PhotoFrame frame={look.orange} />
      </Animated.View>
      {size === 'large' ? (
        <Animated.View style={[styles.badge, badge]}>
          <View style={styles.plusH} />
          <View style={styles.plusV} />
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    position: 'absolute',
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
  },
  ground: {
    position: 'absolute',
    bottom: 0,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(31,29,61,0.2)',
  },
  groundSmall: { left: 8, width: 48 },
  groundLarge: { left: 22, width: 100, height: 8, borderRadius: 4 },
  badge: {
    position: 'absolute',
    right: 4,
    bottom: 10,
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: RP.purple,
    borderBottomWidth: 3,
    borderBottomColor: RP.purpleShade,
  },
  plusH: {
    position: 'absolute',
    width: 14,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: '#FFFFFF',
  },
  plusV: {
    position: 'absolute',
    width: 3,
    height: 14,
    borderRadius: 1.5,
    backgroundColor: '#FFFFFF',
  },
});
