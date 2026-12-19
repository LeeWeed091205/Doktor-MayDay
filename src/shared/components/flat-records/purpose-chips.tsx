import { Pressable, StyleSheet, View } from 'react-native';

import { RP } from '@/shared/components/flat-records/record-palette';
import { ThemedText } from '@/shared/components/themed-text';

/** The quick choices of "Mục đích"; "Khác" opens a box for any other purpose. */
export const PURPOSES = ['Ảnh tổn thương', 'Kết quả xét nghiệm', 'Đơn thuốc', 'Khác'] as const;
export type Purpose = (typeof PURPOSES)[number];

type PurposeChipsProps = {
  /** The chosen quick choice, or undefined for none. */
  value: Purpose | undefined;
  /** Pressing the chosen chip again clears the choice. */
  onChange: (value: Purpose | undefined) => void;
  disabled?: boolean;
};

/** "Mục đích" as a group of chips (10 px corners): the chosen one is pale orange with an orange edge. */
export function PurposeChips({ value, onChange, disabled = false }: PurposeChipsProps) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Mục đích" style={styles.group}>
      {PURPOSES.map((purpose) => {
        const selected = purpose === value;
        return (
          <Pressable
            key={purpose}
            accessibilityRole="button"
            accessibilityState={{ selected, disabled }}
            disabled={disabled}
            onPress={() => onChange(selected ? undefined : purpose)}
            style={[styles.chip, selected && styles.chipOn]}>
            <ThemedText style={[styles.text, selected && styles.textOn]}>{purpose}</ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  group: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: RP.chipBorder,
    backgroundColor: '#FFFFFF',
  },
  chipOn: {
    borderColor: RP.orange,
    backgroundColor: RP.orangeSoft,
  },
  text: {
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 600,
    color: RP.purpleDeep,
  },
  textOn: {
    color: RP.orangeText,
  },
});
