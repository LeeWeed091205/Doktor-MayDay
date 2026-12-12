import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

/** The round radio of the patient design: a white disc inside a 7 px primary ring when chosen, a thin grey ring when not. */
export function RadioDot({ selected, danger = false }: { selected: boolean; danger?: boolean }) {
  return (
    <View
      style={[styles.dot, selected ? styles.dotSelected : styles.dotIdle, selected && danger && styles.dotDanger]}
    />
  );
}

type ChoiceRowProps = {
  label: string;
  selected: boolean;
  /** The red answer of a question that raises an alarm (BN-16 "Lan rộng / nặng lên nhanh"). */
  danger?: boolean;
  onPress: () => void;
};

/** One answer of a single-choice question (BN-10): at least 52 px high, primary-tinted with a 2 px border when chosen. */
export function ChoiceRow({ label, selected, danger = false, onPress }: ChoiceRowProps) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={[styles.row, selected && styles.rowSelected, selected && danger && styles.rowDanger]}>
      <RadioDot selected={selected} danger={danger} />
      <ThemedText
        themeColor={selected && danger ? 'error' : 'text'}
        style={[styles.label, selected && styles.labelSelected]}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
  },
  rowSelected: {
    // The chosen row has a 2 px border; the padding drops by 1 px so the row keeps its size.
    paddingVertical: 11,
    paddingHorizontal: 13,
    borderWidth: 2,
    borderColor: Colors.primary,
    backgroundColor: Colors.primarySoft,
  },
  rowDanger: {
    borderColor: Colors.error,
    backgroundColor: Colors.errorSoft,
  },
  dotDanger: {
    borderColor: Colors.error,
  },
  dot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.background,
  },
  dotIdle: {
    borderWidth: 1.5,
    borderColor: Colors.tagDefaultBorder,
  },
  dotSelected: {
    borderWidth: 7,
    borderColor: Colors.primary,
  },
  label: {
    flex: 1,
    minWidth: 0,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 400,
  },
  labelSelected: {
    fontWeight: 600,
  },
});
