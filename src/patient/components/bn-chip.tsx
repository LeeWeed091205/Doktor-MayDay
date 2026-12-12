import { Pressable, StyleSheet } from 'react-native';

import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

type BnChipProps = {
  label: string;
  selected: boolean;
  /** Filled red instead of primary when chosen: a dangerous answer (BN-B4b "Họng – thanh quản"). */
  danger?: boolean;
  onPress: () => void;
};

/** A pill to tick one of several answers (the conditions of BN-18): 44 high, filled primary with a tick when chosen. */
export function BnChip({ label, selected, danger = false, onPress }: BnChipProps) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={[styles.chip, selected && styles.chipSelected, selected && danger && styles.chipDanger]}>
      {selected ? (
        <ThemedText themeColor="onPrimary" style={styles.tick}>
          ✓
        </ThemedText>
      ) : null}
      <ThemedText themeColor={selected ? 'onPrimary' : 'text'} style={[styles.label, selected && styles.labelSelected]}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: Colors.tagDefaultBorder,
    backgroundColor: Colors.background,
  },
  chipSelected: {
    borderColor: 'transparent',
    backgroundColor: Colors.primary,
  },
  chipDanger: {
    backgroundColor: Colors.error,
  },
  tick: {
    fontSize: 13,
    lineHeight: 16,
    fontWeight: 700,
  },
  label: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 500,
  },
  labelSelected: {
    fontWeight: 600,
  },
});
