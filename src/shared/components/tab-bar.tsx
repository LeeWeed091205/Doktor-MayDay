import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { useEffect, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';

import { AntIcon } from '@/shared/components/icons/ant-icon';
import type { AntIconName } from '@/shared/components/icons/ant-icon-paths';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

/** Icons follow the design's tab bar: some turn solid when selected, others stay outlined. */
export type TabConfig = { label: string; idle: AntIconName; active: AntIconName };

type TabBarProps = BottomTabBarProps & {
  /** Keyed by route name; a route without an entry is not drawn. */
  tabs: Record<string, TabConfig>;
  /** Unread count per route name; a route with 0 or no entry shows no badge. */
  badges?: Record<string, number>;
};

/** The bar is the purple of the theme; the selected tab sits in an orange circle on it. */
const BAR_FILL = Colors.primary;
/** Icon and label of a tab that is not selected: white, a little faded, so the selected one stands out. */
const IDLE = 'rgba(255,255,255,0.7)';

function useKeyboardVisible() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setVisible(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setVisible(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return visible;
}

/** Colour of the circle behind the selected tab: the orange accent of the theme. */
const CIRCLE_COLOR = Colors.accent;
const BAR_PADDING_X = 8;
const BAR_PADDING_TOP = 4;
const CIRCLE = 32;
const ICON_BOX = 26;
// Low damping gives the circle its inertia: it overshoots the next tab a little and settles back.
const GLIDE = { damping: 11, stiffness: 150, mass: 0.9 };

// Shared by the doctor, patient, admin and nurse apps. The selected item sits in a soft circle that glides to the next tab
// with a spring (and squashes a little when it leaves), the icon and label change colour and weight.
export function TabBar({ state, emitter, navigateToTab, insets, tabs, badges }: TabBarProps) {
  const keyboardVisible = useKeyboardVisible();
  const [barWidth, setBarWidth] = useState(0);
  const visible = state.routes.filter((route) => tabs[route.name]);
  const focusedKey = state.routes[state.index]?.key;
  const focusedSlot = Math.max(
    0,
    visible.findIndex((route) => route.key === focusedKey),
  );
  const slotWidth = visible.length > 0 ? (barWidth - BAR_PADDING_X * 2) / visible.length : 0;
  // The top padding and the bottom inset are shared out evenly, so the icons sit in the middle of the bar, not near its top.
  const padV = (BAR_PADDING_TOP + Math.max(insets.bottom, 4)) / 2;
  const circleX = useSharedValue(0);
  const squash = useSharedValue(1);
  const placed = useSharedValue(false);

  useEffect(() => {
    if (slotWidth <= 0) {
      return;
    }
    const target = BAR_PADDING_X + slotWidth * (focusedSlot + 0.5) - CIRCLE / 2;
    if (!placed.value) {
      // First layout: no glide from the left edge.
      circleX.value = target;
      placed.value = true;
      return;
    }
    circleX.value = withSpring(target, GLIDE);
    squash.value = withSequence(withTiming(0.82, { duration: 110 }), withSpring(1, { damping: 7, stiffness: 180 }));
  }, [focusedSlot, slotWidth, circleX, squash, placed]);

  const circleStyle = useAnimatedStyle(() => ({
    opacity: placed.value ? 1 : 0,
    transform: [{ translateX: circleX.value }, { scaleX: 2 - squash.value }, { scaleY: squash.value }],
  }));

  if (keyboardVisible) {
    return null;
  }

  return (
    <View style={styles.fill}>
      <View style={[styles.bar, { paddingTop: padV, paddingBottom: padV }]} onLayout={(event) => setBarWidth(event.nativeEvent.layout.width)}>
        <Animated.View
          pointerEvents="none"
          style={[styles.circle, { top: padV + ICON_BOX / 2 - CIRCLE / 2 }, circleStyle]}
        />
        {state.routes.map((route, index) => {
          const tab = tabs[route.name];
          if (!tab) {
            return null;
          }
          const focused = state.index === index;
          const color = focused ? Colors.onPrimary : IDLE;
          const badge = badges?.[route.name] ?? 0;
          const showBadge = badge > 0;

          function handlePress() {
            // Same sequence as the library's own tab bar: let listeners cancel the press, then switch tab.
            const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!focused && !event.defaultPrevented) {
              navigateToTab(route.key);
            }
          }

          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityLabel={showBadge ? `${tab.label}, ${badge} chưa xem` : tab.label}
              accessibilityState={{ selected: focused }}
              onPress={handlePress}
              style={styles.item}>
              <View style={styles.iconBox}>
                <AntIcon name={focused ? tab.active : tab.idle} size={18} color={color} />
                {showBadge ? (
                  <View style={styles.badge}>
                    <ThemedText style={styles.badgeText}>{badge > 9 ? '9+' : badge}</ThemedText>
                  </View>
                ) : null}
              </View>
              <ThemedText style={[styles.label, { color: focused ? Colors.onPrimary : IDLE }, focused && styles.labelActive]}>
                {tab.label}
              </ThemedText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Transparent, so the rounded top corners of the bar show the screen behind them.
  fill: {
    backgroundColor: 'transparent',
  },
  bar: {
    flexDirection: 'row',
    paddingHorizontal: BAR_PADDING_X,
    backgroundColor: BAR_FILL,
    // A soft top: rounded corners and a shadow that lifts the bar off the screen above it.
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.28,
    shadowRadius: 14,
    elevation: 14,
  },
  // Wraps the icon of the selected tab; `top` is set where it is used, centred on the icon box.
  circle: {
    position: 'absolute',
    left: 0,
    width: CIRCLE,
    height: CIRCLE,
    borderRadius: CIRCLE / 2,
    backgroundColor: CIRCLE_COLOR,
    shadowColor: CIRCLE_COLOR,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 4,
  },
  iconBox: {
    width: ICON_BOX,
    height: ICON_BOX,
    alignItems: 'center',
    justifyContent: 'center',
  },
  item: {
    flex: 1,
    minHeight: 36,
    alignItems: 'center',
    gap: 0,
  },
  label: {
    fontSize: 10,
    lineHeight: 12,
  },
  labelActive: {
    fontWeight: 600,
  },
  badge: {
    position: 'absolute',
    // The design puts the badge's left edge 6 px right of the item's centre, which is the icon's centre (24 / 2 + 6).
    top: -2,
    left: 16,
    minWidth: 16,
    height: 16,
    paddingHorizontal: 4,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: Colors.primary,
    backgroundColor: Colors.error,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: Colors.background,
    fontSize: 10,
    lineHeight: 14,
    fontWeight: 600,
  },
});
