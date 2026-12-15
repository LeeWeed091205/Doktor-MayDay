import type { ReactNode } from 'react';
import Animated, { Easing, SlideInLeft, SlideInRight } from 'react-native-reanimated';

export type TabDirection = 'forward' | 'back';

type TabTransitionProps = {
  /** A new key mounts the content again, which plays the slide. */
  tabKey: string;
  /** `forward` slides the new tab in from the right (a tab further along the bar), `back` from the left. */
  direction: TabDirection;
  children: ReactNode;
};

const DURATION = 280;

/**
 * Slides a tab's content in when the tab changes. Only an entering animation: an exiting one inside a ScrollView flickers
 * on Android. The parent clips what is still off screen.
 */
export function TabTransition({ tabKey, direction, children }: TabTransitionProps) {
  const entering = (direction === 'forward' ? SlideInRight : SlideInLeft)
    .duration(DURATION)
    .easing(Easing.bezier(0.2, 0.8, 0.2, 1));
  return (
    <Animated.View key={tabKey} entering={entering}>
      {children}
    </Animated.View>
  );
}
