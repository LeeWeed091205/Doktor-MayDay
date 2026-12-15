import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

type FilterPillProps = {
  label: string;
  selected: boolean;
  onPress: () => void;
  /** Fill of the pill when it is selected: each filter has its own colour. */
  color?: string;
  /** Colour of a small dot before the label (a status). */
  dot?: string;
};

/** A filter of the record list: a white pill that fills with its own colour when selected. */
export function FilterPill({ label, selected, onPress, color = Colors.primary, dot }: FilterPillProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.pill, selected ? { backgroundColor: color, borderColor: color } : styles.idle]}>
      {dot ? <View style={[styles.dot, { backgroundColor: selected ? Colors.onPrimary : dot }]} /> : null}
      <ThemedText numberOfLines={1} style={[styles.label, { color: selected ? Colors.onPrimary : Colors.text }]}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 36,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1,
  },
  idle: {
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  label: {
    flexShrink: 0,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 600,
  },
});
