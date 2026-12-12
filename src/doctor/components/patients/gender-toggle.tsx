import { Pressable, StyleSheet, View } from 'react-native';

import type { PatientGender } from '@/doctor/api/patients';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors, Radius } from '@/shared/constants/theme';

const OPTIONS: { value: PatientGender; label: string }[] = [
  { value: 'male', label: 'Nam' },
  { value: 'female', label: 'Nữ' },
];

type GenderToggleProps = {
  value: PatientGender;
  onChange: (value: PatientGender) => void;
};

/** Nam / Nữ pair of BS-22: the chosen one has a primary-tinted fill, a 2 px primary border and bold primary text. */
export function GenderToggle({ value, onChange }: GenderToggleProps) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Giới tính" style={styles.row}>
      {OPTIONS.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            accessibilityLabel={option.label}
            onPress={() => onChange(option.value)}
            style={[styles.option, selected ? styles.selected : styles.idle]}>
            <ThemedText themeColor={selected ? 'primary' : 'text'} style={[styles.label, selected && styles.labelSelected]}>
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
    height: 52,
    flexDirection: 'row',
    gap: 8,
  },
  option: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.control,
  },
  idle: {
    backgroundColor: Colors.fillQuaternary,
  },
  selected: {
    backgroundColor: Colors.primarySoft,
    borderWidth: 2,
    borderColor: Colors.primary,
  },
  label: {
    fontSize: 16,
    lineHeight: 24,
  },
  labelSelected: {
    fontWeight: 600,
  },
});
