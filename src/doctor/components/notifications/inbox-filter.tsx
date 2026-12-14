import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

export type InboxFilterValue = 'all' | 'alerts' | 'unread';

type InboxFilterProps = {
  value: InboxFilterValue;
  counts: Record<InboxFilterValue, number>;
  onChange: (value: InboxFilterValue) => void;
};

const OPTIONS: { value: InboxFilterValue; label: string }[] = [
  { value: 'all', label: 'Tất cả' },
  { value: 'alerts', label: 'Cảnh báo' },
  { value: 'unread', label: 'Chưa xem' },
];

/**
 * Filter chips of BS-50: "Tất cả · n", "Cảnh báo · n", "Chưa xem · n". The selected chip is solid primary; the others
 * are white with a 2 px primary border (the design's `chipOn` and `chipOff`). 44 px tall, fully rounded.
 */
export function InboxFilter({ value, counts, onChange }: InboxFilterProps) {
  return (
    <View accessibilityRole="tablist" style={styles.row}>
      {OPTIONS.map((option) => {
        const selected = option.value === value;
        const label = `${option.label} · ${counts[option.value]}`;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={label}
            onPress={() => onChange(option.value)}
            style={[styles.chip, selected ? styles.chipOn : styles.chipOff]}>
            {/* ASSUMPTION [Unverified]: the design does not state the chip font size; three chips must fit 342 px, so the
                text shrinks a little instead of being cut. */}
            <ThemedText
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.85}
              themeColor={selected ? 'onPrimary' : 'primary'}
              style={styles.text}>
              {label}
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 8,
  },
  chip: {
    height: 44,
    flexShrink: 1,
    paddingHorizontal: 14,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipOn: {
    backgroundColor: Colors.primary,
    borderWidth: 2,
    borderColor: Colors.primary,
  },
  chipOff: {
    backgroundColor: Colors.background,
    borderWidth: 2,
    borderColor: Colors.primary,
  },
  text: {
    fontSize: 14,
    lineHeight: 22,
    fontWeight: 600,
  },
});
