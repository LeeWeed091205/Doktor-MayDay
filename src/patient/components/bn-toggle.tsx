import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

type Option<T extends string> = { value: T; label: string };

type BnToggleProps<T extends string> = {
  /** Shown above the buttons. Without it the group is named for screen readers by `accessibilityLabel`. */
  label?: string;
  accessibilityLabel?: string;
  options: readonly Option<T>[];
  value?: T;
  onChange: (value: T) => void;
  /** Height of the buttons when the screen's is not 48 (BN-B7 rows use 44). */
  minHeight?: number;
};

/** A labelled pair (or row) of buttons to pick one value, as the "Giới tính" of BN-11: 48 high, chosen one has a 2 px primary border. */
export function BnToggle<T extends string>({
  label,
  accessibilityLabel,
  options,
  value,
  onChange,
  minHeight,
}: BnToggleProps<T>) {
  return (
    <View style={styles.container}>
      {label ? (
        <ThemedText themeColor="inkSecondary" style={styles.label}>
          {label}
        </ThemedText>
      ) : null}
      <View accessibilityRole="radiogroup" accessibilityLabel={label ?? accessibilityLabel} style={styles.row}>
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="radio"
              accessibilityLabel={option.label}
              accessibilityState={{ checked: selected }}
              onPress={() => onChange(option.value)}
              style={[styles.option, minHeight !== undefined && { minHeight }, selected && styles.optionSelected]}>
              <ThemedText themeColor={selected ? 'primary' : 'text'} style={[styles.optionText, selected && styles.optionTextSelected]}>
                {option.label}
              </ThemedText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    gap: 6,
  },
  label: {
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 500,
  },
  row: {
    flexDirection: 'row',
    gap: 8,
  },
  // `alignItems: 'stretch'` + centred text: the label fills the button, so Android does not cut its last word ("Trên 24 giờ" showed
  // as "Trên 24" until it was chosen). Same fix as the role tabs and the BS-01b title.
  option: {
    flex: 1,
    minHeight: 48,
    alignItems: 'stretch',
    justifyContent: 'center',
    paddingVertical: 4,
    paddingHorizontal: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.tagDefaultBorder,
    backgroundColor: Colors.background,
  },
  optionSelected: {
    borderWidth: 2,
    borderColor: Colors.primary,
    backgroundColor: Colors.primarySoft,
  },
  optionText: {
    fontSize: 14,
    lineHeight: 18,
    fontWeight: 500,
    textAlign: 'center',
  },
  optionTextSelected: {
    fontWeight: 600,
  },
});
