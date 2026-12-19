import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Pressable, ScrollView, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { ThemedText } from '@/shared/components/themed-text';

export type RecordTab = 'overview' | 'clinical' | 'form' | 'exams' | 'home' | 'files';

const TABS: { id: RecordTab; label: string }[] = [
  { id: 'overview', label: 'Tổng quan' },
  { id: 'clinical', label: 'Bệnh án lâm sàng' },
  { id: 'form', label: 'Biểu mẫu' },
  { id: 'exams', label: 'Phiên khám' },
  { id: 'home', label: 'Diễn biến tại nhà' },
  { id: 'files', label: 'Tệp' },
];

/** Position of a tab on the bar, which tells the content which way to slide. */
export function recordTabIndex(tab: RecordTab): number {
  return TABS.findIndex((candidate) => candidate.id === tab);
}

const LABEL_INSET = 12;
const SLIDE_MS = 260;
const EASE = Easing.bezier(0.2, 0.8, 0.2, 1);

type Place = { x: number; width: number };

type RecordTabsProps = {
  value: RecordTab;
  onChange: (tab: RecordTab) => void;
};

/**
 * The six tabs of D3, scrolling sideways (six Vietnamese labels do not fit a phone's width). One rounded underline glides
 * under the selected tab, and the bar scrolls so the selected tab stays in view.
 */
export function RecordTabs({ value, onChange }: RecordTabsProps) {
  const reduceMotion = useReducedMotion();
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);
  const [places, setPlaces] = useState<Partial<Record<RecordTab, Place>>>({});
  const left = useSharedValue(0);
  const width = useSharedValue(0);
  // The underline jumps to the first tab it measures and glides from then on.
  const placed = useRef(false);

  const place = places[value];
  useEffect(() => {
    if (!place) return;
    if (!placed.current || reduceMotion) {
      left.value = place.x;
      width.value = place.width;
      placed.current = true;
    } else {
      left.value = withTiming(place.x, { duration: SLIDE_MS, easing: EASE });
      width.value = withTiming(place.width, { duration: SLIDE_MS, easing: EASE });
    }
    scroller.current?.scrollTo({ x: Math.max(place.x - 24, 0), animated: !reduceMotion });
  }, [place, reduceMotion, left, width]);

  const underline = useAnimatedStyle(() => ({
    width: width.value,
    transform: [{ translateX: left.value }],
  }));

  function measure(tab: RecordTab, event: LayoutChangeEvent) {
    const { x, width: tabWidth } = event.nativeEvent.layout;
    // The underline spans the label only: 12 px in from each side of the tab.
    const place = { x: x + LABEL_INSET, width: Math.max(tabWidth - LABEL_INSET * 2, 0) };
    setPlaces((prev) => (prev[tab]?.x === place.x && prev[tab]?.width === place.width ? prev : { ...prev, [tab]: place }));
  }

  return (
    <ScrollView
      ref={scroller}
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityRole="tablist"
      style={styles.bar}
      contentContainerStyle={styles.row}>
      {TABS.map((tab) => {
        const selected = tab.id === value;
        return (
          <Pressable
            key={tab.id}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onLayout={(event) => measure(tab.id, event)}
            onPress={() => onChange(tab.id)}
            style={styles.tab}>
            <ThemedText
              numberOfLines={1}
              style={[styles.label, selected && styles.labelSelected]}>
              {tab.label}
            </ThemedText>
          </Pressable>
        );
      })}
      <View pointerEvents="none" style={styles.track}>
        <Animated.View style={[styles.underline, underline]} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexGrow: 0,
    borderBottomWidth: 1,
    borderBottomColor: '#EEEAF6',
  },
  row: {
    gap: 4,
    paddingHorizontal: 16,
  },
  tab: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  label: {
    fontSize: 14,
    lineHeight: 22,
    fontWeight: 500,
    color: '#6A6785',
  },
  labelSelected: {
    fontWeight: 700,
    color: '#3A2C99',
  },
  track: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'flex-end',
  },
  underline: {
    height: 3,
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
    backgroundColor: '#F26B3A',
  },
});
