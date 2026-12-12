import { useEffect, useState } from 'react';
import type { LayoutChangeEvent, StyleProp, ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

type AnimatedIllustrationProps = {
  /** 'rise' = design keyframes docUp. 'pop-float' = decoIn then decoFloat. */
  kind: 'rise' | 'pop-float';
  /** Delay in ms before decoIn starts (pop-float only). */
  delay?: number;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
};

const RISE_DELAY = 250;
const RISE_DURATION = 1100;
const POP_DURATION = 600;
const FLOAT_HALF = 2000;

/** Wraps an illustration with the design's entrance animation. With reduce-motion on, it shows the end state. */
export function AnimatedIllustration({ kind, delay = 0, children, style }: AnimatedIllustrationProps) {
  const reduceMotion = useReducedMotion();
  const progress = useSharedValue(reduceMotion ? 1 : 0);
  const float = useSharedValue(0);
  const [height, setHeight] = useState(0);

  useEffect(() => {
    if (reduceMotion) {
      progress.value = 1;
      float.value = 0;
      return;
    }
    if (kind === 'rise') {
      progress.value = withDelay(
        RISE_DELAY,
        withTiming(1, { duration: RISE_DURATION, easing: Easing.bezier(0.2, 0.8, 0.2, 1) }),
      );
      return;
    }
    progress.value = withDelay(delay, withTiming(1, { duration: POP_DURATION, easing: Easing.out(Easing.ease) }));
    float.value = withDelay(
      delay + POP_DURATION,
      withRepeat(
        withSequence(
          withTiming(-8, { duration: FLOAT_HALF, easing: Easing.inOut(Easing.ease) }),
          withTiming(0, { duration: FLOAT_HALF, easing: Easing.inOut(Easing.ease) }),
        ),
        -1,
      ),
    );
  }, [reduceMotion, kind, delay, progress, float]);

  const animatedStyle = useAnimatedStyle(() => {
    const p = progress.value;
    if (kind === 'rise') {
      // docUp: from translateY(70%) and transparent; fully opaque at 60% of the run.
      return {
        opacity: Math.min(p / 0.6, 1),
        transform: [{ translateY: (1 - p) * 0.7 * height }],
      };
    }
    return {
      opacity: p,
      transform: [{ translateY: float.value }, { scale: 0.4 + 0.6 * p }, { rotate: `${-20 * (1 - p)}deg` }],
    };
  });

  return (
    <Animated.View
      onLayout={kind === 'rise' ? (e: LayoutChangeEvent) => setHeight(e.nativeEvent.layout.height) : undefined}
      style={[style, animatedStyle]}>
      {children}
    </Animated.View>
  );
}
