import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

export type ChoiceOption<T extends string> = { value: T; label: string };

type ChoiceGroupProps<T extends string> = {
  options: ChoiceOption<T>[];
  value: T | undefined;
  onChange: (value: T) => void;
  accessibilityLabel: string;
  /** "row" puts short options side by side (20 px radios); "list" stacks long ones (22 px radios). */
  layout?: 'row' | 'list';
};

/** Single choice of the record forms: radios with the label at the right; the chosen radio has a thick primary ring. */
export function ChoiceGroup<T extends string>({ options, value, onChange, accessibilityLabel, layout = 'row' }: ChoiceGroupProps<T>) {
  const list = layout === 'list';
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={accessibilityLabel} style={list ? styles.list : styles.row}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            accessibilityLabel={option.label}
            onPress={() => onChange(option.value)}
            style={[styles.option, list && styles.optionList]}>
            <View
              style={[
                list ? styles.radioList : styles.radioRow,
                selected ? (list ? styles.ringList : styles.ringRow) : styles.ringIdle,
              ]}
            />
            <ThemedText style={[styles.label, !list && selected && styles.labelSelected]}>{option.label}</ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: 24,
  },
  list: {
    flexDirection: 'column',
  },
  option: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  optionList: {
    gap: 12,
  },
  radioRow: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: Colors.background,
  },
  radioList: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.background,
  },
  // ASSUMPTION [Unverified]: the design uses `--ant-color-border` for an unchosen radio; `fill` is the closest token.
  ringIdle: {
    borderWidth: 1.5,
    borderColor: Colors.fill,
  },
  ringRow: {
    borderWidth: 6,
    borderColor: Colors.primary,
  },
  ringList: {
    borderWidth: 7,
    borderColor: Colors.primary,
  },
  label: {
    flexShrink: 1,
    fontSize: 15,
    lineHeight: 22,
  },
  labelSelected: {
    fontWeight: 500,
  },
});
