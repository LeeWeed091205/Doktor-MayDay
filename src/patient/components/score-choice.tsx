import { Pressable, StyleSheet, View } from 'react-native';

import { RadioDot } from '@/patient/components/choice-row';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

type ScoreChoiceRowProps = {
  label: string;
  /** The points the answer is worth, printed at the right ("1đ"). */
  points: number;
  selected: boolean;
  onPress: () => void;
};

/** One answer of the wheal-count question (BN-61): a radio row like `ChoiceRow` with its points at the right. */
export function ScoreChoiceRow({ label, points, selected, onPress }: ScoreChoiceRowProps) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={`${label}, ${points} điểm`}
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={[styles.row, selected && styles.rowSelected]}>
      <RadioDot selected={selected} />
      <ThemedText style={[styles.label, selected && styles.labelSelected]}>{label}</ThemedText>
      <ThemedText themeColor={selected ? 'primary' : 'inkTertiary'} style={styles.points}>
        {points}đ
      </ThemedText>
    </Pressable>
  );
}

type ChipGridProps<T extends string | number> = {
  options: readonly { value: T; label: string }[];
  value: T | undefined;
  onChange: (value: T) => void;
  accessibilityLabel: string;
  /** 48 for the itch scale of BN-61, 44 for the scales of BN-63. */
  minHeight?: number;
  fontSize?: number;
};

/** A single row of equal answer chips (itch level, AAS7 scales): the chosen one gets a 2 px purple border and soft fill. */
export function ChipGrid<T extends string | number>({
  options,
  value,
  onChange,
  accessibilityLabel,
  minHeight = 48,
  fontSize = 13,
}: ChipGridProps<T>) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={accessibilityLabel} style={styles.grid}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityLabel={option.label}
            accessibilityState={{ checked: selected }}
            onPress={() => onChange(option.value)}
            style={[styles.chip, { minHeight }, selected && styles.chipSelected]}>
            <ThemedText
              themeColor={selected ? 'primary' : 'text'}
              style={[styles.chipText, { fontSize }, selected && styles.chipTextSelected]}>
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
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
  },
  rowSelected: {
    // 2 px border instead of 1: the padding drops by 1 px so the row keeps its size.
    paddingHorizontal: 13,
    borderWidth: 2,
    borderColor: Colors.primary,
    backgroundColor: Colors.primarySoft,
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
  points: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: 600,
  },
  grid: {
    flexDirection: 'row',
    gap: 8,
  },
  chip: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: 6,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.tagDefaultBorder,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipSelected: {
    borderWidth: 2,
    borderColor: Colors.primary,
    backgroundColor: Colors.primarySoft,
  },
  chipText: {
    textAlign: 'center',
    lineHeight: 18,
    fontWeight: 500,
  },
  chipTextSelected: {
    fontWeight: 600,
  },
});
