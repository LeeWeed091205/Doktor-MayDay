import { Pressable, StyleSheet, View } from 'react-native';

import type { PatientSearchMode } from '@/doctor/api/patients';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

const OPTIONS: { value: PatientSearchMode; label: string }[] = [
  { value: 'name', label: 'Họ tên' },
  { value: 'phone', label: 'Số điện thoại' },
];

type SearchModeToggleProps = {
  value: PatientSearchMode;
  onChange: (value: PatientSearchMode) => void;
};

/** Two pill buttons under the search field (BS-20): the chosen one is filled, the other has a 2 px primary outline. */
export function SearchModeToggle({ value, onChange }: SearchModeToggleProps) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Tìm theo" style={styles.row}>
      {OPTIONS.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            accessibilityLabel={option.label}
            onPress={() => onChange(option.value)}
            style={[styles.pill, selected ? styles.selected : styles.idle]}>
            <ThemedText themeColor={selected ? 'onPrimary' : 'primary'} style={styles.label}>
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
  pill: {
    height: 44,
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderRadius: 22,
  },
  selected: {
    backgroundColor: Colors.primary,
  },
  idle: {
    borderWidth: 2,
    borderColor: Colors.primary,
  },
  label: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: 600,
  },
});
