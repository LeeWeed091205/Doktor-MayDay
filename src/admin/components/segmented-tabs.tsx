import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

type SegmentedTabsProps<T extends string> = {
  options: { value: T; label: string; disabled?: boolean }[];
  value: T;
  onChange: (next: T) => void;
};

/**
 * Two to four options in one grey track; the chosen one is a white pill (AD-20 "Bác sĩ | Bệnh nhân | NCV"). Later screens
 * (AD-28, AD-30, AD-32) use it too.
 */
export function SegmentedTabs<T extends string>({ options, value, onChange }: SegmentedTabsProps<T>) {
  return (
    <View accessibilityRole="tablist" style={styles.track}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityLabel={option.label}
            accessibilityState={{ selected, disabled: option.disabled === true }}
            disabled={option.disabled}
            // The pill is 40 px high; the touch area grows to 44.
            hitSlop={{ top: 2, bottom: 2 }}
            onPress={() => onChange(option.value)}
            style={[styles.item, selected && styles.itemSelected, option.disabled && styles.itemDisabled]}>
            <ThemedText
              numberOfLines={1}
              themeColor={selected ? 'text' : 'inkSecondary'}
              style={[styles.label, { fontWeight: selected ? 600 : 500 }]}>
              {option.label}
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  // Design: gap 4, padding 4, radius 14, 4% black fill.
  track: {
    flexDirection: 'row',
    gap: 4,
    padding: 4,
    borderRadius: 14,
    backgroundColor: Colors.fillTertiary,
  },
  // Design: min height 40, radius 10, 14 px text.
  item: {
    flex: 1,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
  },
  itemSelected: {
    backgroundColor: Colors.background,
    shadowColor: Colors.text,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 1,
  },
  itemDisabled: {
    opacity: 0.4,
  },
  label: {
    fontSize: 14,
    lineHeight: 20,
  },
});
