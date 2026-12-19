import { Pressable, StyleSheet, View } from 'react-native';

import { RP, type RecordTone } from '@/shared/components/flat-records/record-palette';
import { ThemedText } from '@/shared/components/themed-text';

type FilterChipProps = {
  label: string;
  selected: boolean;
  onPress: () => void;
  /** Colour family of the chip once selected: the one of the type it filters (see `recordTone`); purple for a status. */
  tone?: RecordTone;
  /** Small count at the right of the label. */
  count?: number;
  /** Name of the group the chip is in ("Loại bệnh"), read out by the screen reader. */
  group?: string;
};

/**
 * A filter of the record list: a flat 12 px chip. Selected, it fills with its colour and sits on a hard 2 px "shadow" (a
 * darker layer under it, since a blurred shadow is what the design avoids).
 */
export function FilterChip({ label, selected, onPress, tone = 'purple', count, group }: FilterChipProps) {
  const orange = tone === 'orange';
  const fill = orange ? RP.orange : tone === 'grey' ? '#5E5B73' : RP.purple;
  const shade = orange ? RP.orangeShade : tone === 'grey' ? '#3F3D52' : RP.purpleShade;
  const text = selected ? (orange ? RP.ink : '#FFFFFF') : RP.chipText;

  return (
    <View style={[styles.shadow, selected && { backgroundColor: shade }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={group ? `${group}: ${label}${count !== undefined ? `, ${count}` : ''}` : label}
        accessibilityState={{ selected }}
        onPress={onPress}
        style={[styles.chip, selected ? { backgroundColor: fill, borderColor: fill } : styles.idle]}>
        <ThemedText numberOfLines={1} style={[styles.label, { color: text }]}>
          {label}
        </ThemedText>
        {count !== undefined ? (
          <View
            style={[
              styles.badge,
              selected ? { backgroundColor: orange ? 'rgba(31,29,61,0.14)' : 'rgba(255,255,255,0.22)' } : styles.badgeIdle,
            ]}>
            <ThemedText style={[styles.badgeText, { color: selected ? text : RP.purpleDeep }]}>{count}</ThemedText>
          </View>
        ) : null}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  // The layer under a selected chip: it shows as a 2 px edge below it.
  shadow: {
    flexShrink: 0,
    borderRadius: 12,
    paddingBottom: 2,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 38,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  idle: {
    borderColor: RP.chipBorder,
    backgroundColor: '#FFFFFF',
  },
  label: {
    flexShrink: 0,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 600,
  },
  badge: {
    minWidth: 20,
    paddingHorizontal: 5,
    borderRadius: 6,
    alignItems: 'center',
  },
  badgeIdle: {
    backgroundColor: RP.purpleSoft,
  },
  badgeText: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 700,
  },
});
