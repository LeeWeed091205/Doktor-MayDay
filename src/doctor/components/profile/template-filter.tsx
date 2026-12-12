import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

export type TemplateFilterValue = 'all' | 'published' | 'draft';

type TemplateFilterProps = {
  value: TemplateFilterValue;
  onChange: (value: TemplateFilterValue) => void;
};

const OPTIONS: { value: TemplateFilterValue; label: string }[] = [
  { value: 'all', label: 'Tất cả' },
  { value: 'published', label: 'Đã phát hành' },
  { value: 'draft', label: 'Nháp' },
];

/**
 * Filter chips of BS-64. Same look as the chips of BS-50 (44 high, fully rounded; the selected one is solid primary,
 * the others have a 2 px primary border), without counts. "Ngừng dùng" templates only show under "Tất cả".
 */
export function TemplateFilter({ value, onChange }: TemplateFilterProps) {
  return (
    <View accessibilityRole="tablist" style={styles.row}>
      {OPTIONS.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => onChange(option.value)}
            style={[styles.chip, selected ? styles.chipOn : styles.chipOff]}>
            <ThemedText numberOfLines={1} themeColor={selected ? 'onPrimary' : 'primary'} style={styles.text}>
              {option.label}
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
    paddingHorizontal: 16,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipOn: {
    backgroundColor: Colors.primary,
  },
  chipOff: {
    backgroundColor: Colors.background,
  },
  text: {
    fontSize: 14,
    lineHeight: 22,
    fontWeight: 600,
  },
});
