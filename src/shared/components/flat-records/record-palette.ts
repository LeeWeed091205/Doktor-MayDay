import { useEffect } from 'react';
import {
  cancelAnimation,
  Easing,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

/**
 * Flat orange and purple of the record list (D1): no gradient, no blurred shadow. Text on each fill keeps a contrast of
 * at least 4.5:1.
 */
export const RP = {
  ink: '#1F1D3D',
  purple: '#4B3BB5',
  purpleDeep: '#3A2C99',
  purpleSoft: '#EFECFF',
  purpleBorder: '#DED8FF',
  purpleShade: '#2E2378',
  orange: '#F26B3A',
  orangeText: '#A63E15',
  orangeSoft: '#FFF1EA',
  orangeBorder: '#FFD9C7',
  orangeShade: '#B4441A',
  grey: '#F3F2F6',
  greyBorder: '#E4E2EA',
  greyText: '#4F4D63',
  chipBorder: '#E6E1F3',
  chipText: '#2B2A5E',
  codeFill: '#F6F4FD',
  patientCode: '#55536A',
} as const;

/** The one colour family of a record, decided by its type alone (see `recordTone`). */
export type RecordTone = 'purple' | 'orange' | 'grey';

/**
 * A value that runs 0 → 1 → 0 for ever (`periodMs` for the whole round trip), after `delayMs`: the float of the tag icons
 * and of the folder. It stays 0 when the phone asks to reduce motion.
 */
export function useLoop(periodMs: number, delayMs = 0): SharedValue<number> {
  const reduceMotion = useReducedMotion();
  const progress = useSharedValue(0);
  useEffect(() => {
    if (reduceMotion) {
      progress.value = 0;
      return;
    }
    progress.value = withDelay(
      delayMs,
      withRepeat(withTiming(1, { duration: periodMs / 2, easing: Easing.inOut(Easing.ease) }), -1, true),
    );
    return () => cancelAnimation(progress);
  }, [reduceMotion, periodMs, delayMs, progress]);
  return progress;
}
