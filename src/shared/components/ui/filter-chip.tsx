import { Pressable, StyleSheet, type PressableProps } from 'react-native';

import { ThemedText } from '@/shared/components/themed-text';
import { Colors, Radius, Spacing } from '@/shared/constants/theme';

export type FilterChipProps = Omit<PressableProps, 'children' | 'style'> & {
  label: string;
  selected?: boolean;
};

export function FilterChip({ label, selected = false, ...rest }: FilterChipProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      style={[styles.base, selected ? styles.selected : styles.unselected]}
      {...rest}>
      <ThemedText themeColor={selected ? 'onPrimary' : 'text'} style={styles.label}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    // Style guide: filter chips are 44 px high, which is also the minimum touch target.
    height: 44,
    paddingHorizontal: Spacing.three,
    borderWidth: 1,
    borderRadius: Radius.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selected: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  unselected: {
    backgroundColor: Colors.background,
    borderColor: Colors.primaryBorder,
  },
  label: {
    fontWeight: 600,
  },
});
