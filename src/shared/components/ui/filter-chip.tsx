import { Pressable, StyleSheet, View, type PressableProps } from 'react-native';

import { RP } from '@/shared/components/flat-records/record-palette';
import { ThemedText } from '@/shared/components/themed-text';
import { Radius } from '@/shared/constants/theme';

export type FilterChipProps = Omit<PressableProps, 'children' | 'style'> & {
  label: string;
  selected?: boolean;
};

/**
 * Flat chip like the record list's (`flat-records/filter-chip`): selected, it fills purple and sits on a hard 2 px edge
 * (a darker layer, no blurred shadow).
 */
export function FilterChip({ label, selected = false, ...rest }: FilterChipProps) {
  return (
    <View style={[styles.edge, selected && styles.edgeOn]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ selected }}
        style={[styles.base, selected ? styles.selected : styles.unselected]}
        {...rest}>
        <ThemedText style={[styles.label, { color: selected ? '#FFFFFF' : RP.chipText }]}>{label}</ThemedText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  edge: {
    borderRadius: Radius.control,
    paddingBottom: 2,
  },
  edgeOn: {
    backgroundColor: RP.purpleShade,
  },
  base: {
    // Style guide: filter chips are 44 px high, which is also the minimum touch target.
    height: 44,
    paddingHorizontal: 16,
    borderWidth: 1.5,
    borderRadius: Radius.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selected: {
    backgroundColor: RP.purple,
    borderColor: RP.purple,
  },
  unselected: {
    backgroundColor: '#FFFFFF',
    borderColor: RP.chipBorder,
  },
  label: {
    fontWeight: 600,
  },
});
