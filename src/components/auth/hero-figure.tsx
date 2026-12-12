import { useEffect, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

type Placement = {
  right: number;
  /** Negative: how far the figure goes below the sheet's top edge. */
  bottom: number;
};

type HeroFigureProps<Key extends string> = {
  /** Which figure to show. When it changes, the old one slides down and the new one slides up. */
  figureKey: Key;
  /** Size the design draws the figure at. It is used whenever the space allows. */
  maxSize: number;
  placement: (key: Key) => Placement;
  /** The keyboard is up: the figure is not drawn so the sheet gets the room. */
  hidden?: boolean;
  children: (size: number, key: Key) => ReactNode;
};

// Below this the figure is too small to read; the head text then wins the overlap.
const MIN_SIZE = 140;
const ENTER_DELAY = 250;
const ENTER_MS = 1100;
const SWAP_OUT_MS = 260;
const SWAP_IN_MS = 520;
const RISE = Easing.bezier(0.2, 0.8, 0.2, 1);

// The shared value is driven from these helpers so the effects below only call them.
function slideUp(progress: SharedValue<number>, duration: number, delay = 0) {
  progress.value = withDelay(delay, withTiming(1, { duration, easing: RISE }));
}

function slideDown(progress: SharedValue<number>, onOut: () => void) {
  progress.value = withTiming(0, { duration: SWAP_OUT_MS, easing: Easing.in(Easing.ease) }, (finished) => {
    if (finished) {
      runOnJS(onOut)();
    }
  });
}

/**
 * The figure between the coral head and the white sheet (BN-00, BN-05, BS-01). It fills the room that is left and is drawn at
 * `maxSize` or smaller: on a short screen a fixed size climbs over the title. On first show it rises like the design's docUp;
 * when `figureKey` changes the old figure slides down, then the new one slides up. With reduce-motion on it swaps at once.
 */
export function HeroFigure<Key extends string>({ figureKey, maxSize, placement, hidden = false, children }: HeroFigureProps<Key>) {
  const reduceMotion = useReducedMotion();
  const [height, setHeight] = useState<number | null>(null);
  const [figureHeight, setFigureHeight] = useState(0);
  // The figure on screen while a switch is under way; it follows `figureKey` once the old one is out of sight.
  const [shown, setShown] = useState(figureKey);
  const progress = useSharedValue(reduceMotion ? 1 : 0);
  const mounted = useRef(false);
  const swapping = useRef(false);

  const current = reduceMotion ? figureKey : shown;
  const { right, bottom } = placement(current);
  const size = height === null ? maxSize : Math.max(MIN_SIZE, Math.min(maxSize, height - bottom));

  // First show.
  useEffect(() => {
    if (!reduceMotion) {
      slideUp(progress, ENTER_MS, ENTER_DELAY);
    }
  }, [reduceMotion, progress]);

  // Role switch: slide the figure down, swap it when it is out of sight, then slide the next one up (effect below).
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    if (reduceMotion || figureKey === shown) {
      return;
    }
    swapping.current = true;
    slideDown(progress, () => setShown(figureKey));
    // `shown` is read once at the start of the switch; the effect must not rerun when it changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [figureKey]);

  useEffect(() => {
    if (swapping.current) {
      swapping.current = false;
      slideUp(progress, SWAP_IN_MS);
    }
  }, [shown, progress]);

  const animatedStyle = useAnimatedStyle(() => {
    const p = progress.value;
    return {
      opacity: Math.min(p / 0.6, 1),
      transform: [{ translateY: (1 - p) * 0.7 * figureHeight }],
    };
  });

  return (
    <View style={styles.middle} onLayout={(event) => setHeight(event.nativeEvent.layout.height)}>
      {hidden ? null : (
        <Animated.View
          onLayout={(event) => setFigureHeight(event.nativeEvent.layout.height)}
          style={[{ position: 'absolute', right, bottom }, animatedStyle]}>
          {children(size, current)}
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  middle: {
    flex: 1,
    minHeight: 0,
  },
});
