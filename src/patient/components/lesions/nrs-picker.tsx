import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

const VALUES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;

type NrsPickerProps = {
  label: string;
  value: number | null;
  onChange: (value: number) => void;
};

/** A 0 to 10 numeric rating scale as a row of small chips (itch, pain, burning of one photo). */
export function NrsPicker({ label, value, onChange }: NrsPickerProps) {
  return (
    <View style={styles.block}>
      <ThemedText style={styles.label}>
        {label}
        {value != null ? `: ${value}/10` : ''}
      </ThemedText>
      <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.row}>
        {VALUES.map((item) => {
          const selected = item === value;
          return (
            <Pressable
              key={item}
              accessibilityRole="radio"
              accessibilityLabel={`${label} ${item}`}
              accessibilityState={{ checked: selected }}
              onPress={() => onChange(item)}
              style={[styles.chip, selected && styles.chipSelected]}>
              <ThemedText themeColor={selected ? 'onPrimary' : 'text'} style={styles.chipText}>
                {item}
              </ThemedText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  block: {
    gap: 8,
  },
  label: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  chip: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.tagDefaultBorder,
    backgroundColor: Colors.background,
  },
  chipSelected: {
    borderColor: 'transparent',
    backgroundColor: Colors.primary,
  },
  chipText: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 600,
  },
});
