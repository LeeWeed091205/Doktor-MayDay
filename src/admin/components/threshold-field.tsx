import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/shared/components/themed-text';
import { TextField } from '@/shared/components/ui/text-field';

type ThresholdFieldProps = {
  label: string;
  unit: string;
  comparator: '>' | '<';
  /** The text as typed, e.g. "0,01". */
  value: string;
  onChangeText: (text: string) => void;
  error?: string;
};

/** A threshold of AD-43: the label, the comparison sign, a decimal input and the unit. */
export function ThresholdField({ label, unit, comparator, value, onChangeText, error }: ThresholdFieldProps) {
  return (
    <View style={styles.row}>
      <View style={styles.input}>
        <TextField
          label={label}
          accessibilityLabel={`${label}, ${comparator === '>' ? 'lớn hơn' : 'nhỏ hơn'}, đơn vị ${unit}`}
          keyboardType="decimal-pad"
          value={value}
          onChangeText={onChangeText}
          error={error}
        />
      </View>
      <ThemedText themeColor="inkTertiary" style={styles.sign}>
        {comparator}
      </ThemedText>
      <ThemedText themeColor="inkTertiary" style={styles.unit}>
        {unit}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  input: {
    flex: 1,
  },
  sign: {
    width: 14,
    fontSize: 16,
    fontWeight: 600,
    textAlign: 'center',
  },
  unit: {
    width: 48,
    fontSize: 12,
  },
});
