import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { useEffect, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, View } from 'react-native';

import { AntIcon } from '@/shared/components/icons/ant-icon';
import type { AntIconName } from '@/shared/components/icons/ant-icon-paths';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors, Gradients } from '@/shared/constants/theme';

/** Icons follow the design's tab bar: some turn solid when selected, others stay outlined. */
export type TabConfig = { label: string; idle: AntIconName; active: AntIconName };

type TabBarProps = BottomTabBarProps & {
  /** Keyed by route name; a route without an entry is not drawn. */
  tabs: Record<string, TabConfig>;
  /** Unread count per route name; a route with 0 or no entry shows no badge. */
  badges?: Record<string, number>;
};

/** The page gradient ends on this colour, so the bar continues the screen above it without a visible edge. */
const BAR_FILL = Gradients.screen.colors[Gradients.screen.colors.length - 1];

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

// Shared by the doctor and patient apps. The selected item changes colour and weight only (no pill behind it).
export function TabBar({ state, emitter, navigateToTab, insets, tabs, badges }: TabBarProps) {
  const keyboardVisible = useKeyboardVisible();

  if (keyboardVisible) {
    return null;
  }

  return (
    <View style={styles.fill}>
      <View style={[styles.bar, { paddingBottom: insets.bottom }]}>
        {state.routes.map((route, index) => {
          const tab = tabs[route.name];
          if (!tab) {
            return null;
          }
          const focused = state.index === index;
          const color = focused ? Colors.primary : Colors.inkTertiary;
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
              <View>
                <AntIcon name={focused ? tab.active : tab.idle} size={24} color={color} />
                {showBadge ? (
                  <View style={styles.badge}>
                    <ThemedText style={styles.badgeText}>{badge > 9 ? '9+' : badge}</ThemedText>
                  </View>
                ) : null}
              </View>
              <ThemedText
                themeColor={focused ? 'primary' : 'inkTertiary'}
                style={[styles.label, focused && styles.labelActive]}>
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
  // White under the translucent gradient end colour, the way the screens above are painted.
  fill: {
    backgroundColor: Colors.background,
  },
  bar: {
    flexDirection: 'row',
    paddingTop: 8,
    paddingHorizontal: 8,
    backgroundColor: BAR_FILL,
  },
  item: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    gap: 2,
  },
  label: {
    fontSize: 11,
    lineHeight: 16,
  },
  labelActive: {
    fontWeight: 600,
  },
  badge: {
    position: 'absolute',
    // The design puts the badge's left edge 6 px right of the item's centre, which is the icon's centre (24 / 2 + 6).
    top: -4,
    left: 18,
    minWidth: 16,
    height: 16,
    paddingHorizontal: 4,
    borderRadius: 8,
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
