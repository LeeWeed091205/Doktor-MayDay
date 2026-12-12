import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

type RemovableChipProps = {
  label: string;
  onRemove: () => void;
};

/** A filter chip of AD-50 ("Hôm nay ✕"): the ✕ takes the filter group off. */
export function RemovableChip({ label, onRemove }: RemovableChipProps) {
  return (
    <View style={styles.chip}>
      <ThemedText numberOfLines={1} themeColor="onPrimary" style={styles.label}>
        {label}
      </ThemedText>
      {/* The chip is 36 px high; the hit area grows to 44 x 44 around the ✕. */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Bỏ lọc ${label}`}
        hitSlop={{ top: 4, bottom: 4, left: 14, right: 14 }}
        onPress={onRemove}>
        <ThemedText themeColor="onPrimary" style={styles.remove}>
          ✕
        </ThemedText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  // Design: min height 36, padding 0 14, radius 20, gap 6, purple fill, white 14/600.
  chip: {
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: Colors.primary,
  },
  label: {
    flexShrink: 1,
    fontSize: 14,
    lineHeight: 22,
    fontWeight: 600,
  },
  remove: {
    fontSize: 14,
    lineHeight: 22,
    fontWeight: 600,
  },
});
