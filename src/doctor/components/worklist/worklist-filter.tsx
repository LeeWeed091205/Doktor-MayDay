import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

export type WorklistFilterValue = 'all' | 'pending' | 'in_progress';

type WorklistFilterProps = {
  value: WorklistFilterValue;
  counts: Record<WorklistFilterValue, number>;
  /** Without it the control is display-only (BS-10b shows it fixed on "Chờ nhận"). */
  onChange?: (value: WorklistFilterValue) => void;
};

const OPTIONS: { value: WorklistFilterValue; label: string; dot?: string }[] = [
  { value: 'all', label: 'Tất cả' },
  { value: 'pending', label: 'Chờ nhận', dot: Colors.worklistPendingDot },
  { value: 'in_progress', label: 'Đang xử lý', dot: Colors.worklistProgressDot },
];

/** Segmented filter of BS-10: a grey rail with the selected segment lifted on a white pill. */
export function WorklistFilter({ value, counts, onChange }: WorklistFilterProps) {
  return (
    <View accessibilityRole="tablist" style={styles.rail}>
      {OPTIONS.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityLabel={`${option.label}, ${counts[option.value]} hồ sơ`}
            accessibilityState={{ selected, disabled: !onChange }}
            disabled={!onChange}
            hitSlop={{ top: 2, bottom: 2 }}
            onPress={() => onChange?.(option.value)}
            style={[styles.segment, selected && styles.segmentSelected]}>
            {option.dot ? <View style={[styles.dot, { backgroundColor: option.dot }]} /> : null}
            <ThemedText
              themeColor={selected ? 'text' : 'inkSecondary'}
              numberOfLines={1}
              style={[styles.label, { fontWeight: selected ? 600 : 500 }]}>
              {option.label}
            </ThemedText>
            <View style={[styles.count, { backgroundColor: selected ? Colors.primary : Colors.fillSecondary }]}>
              <ThemedText themeColor={selected ? 'onPrimary' : 'inkSecondary'} style={styles.countText}>
                {counts[option.value]}
              </ThemedText>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  rail: {
    flexDirection: 'row',
    gap: 4,
    padding: 4,
    borderRadius: 14,
    backgroundColor: Colors.fillTertiary,
  },
  segment: {
    flex: 1,
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 10,
  },
  segmentSelected: {
    backgroundColor: Colors.background,
    // Design: 0 1px 3px rgba(0,0,0,0.08), 0 1px 2px rgba(0,0,0,0.04).
    shadowColor: Colors.text,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 1,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  label: {
    fontSize: 14,
    lineHeight: 22,
  },
  count: {
    minWidth: 20,
    height: 20,
    paddingHorizontal: 6,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countText: {
    fontSize: 12,
    lineHeight: 20,
    fontWeight: 600,
  },
});
