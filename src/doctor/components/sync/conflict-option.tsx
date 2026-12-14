import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

type ConflictOptionProps = {
  /** "Bản trên máy này" or "Máy chủ · Bệnh nhân sửa 09:50". */
  label: string;
  value: string;
  selected: boolean;
  onPress: () => void;
  /** Set while the choice is being saved, so the card cannot change under the request. */
  disabled?: boolean;
};

/**
 * One of the two copies of a field on BS-44, drawn as a radio card: the chosen one has a 2 px primary border, the soft
 * primary fill and a thick ring; the other has a 1 px border and a thin ring. ASSUMPTION [Unverified]: the idle border
 * is the Ant Design v5 default border colour, approximated by `fill`; the design file does not state it.
 */
export function ConflictOption({ label, value, selected, onPress, disabled = false }: ConflictOptionProps) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={`${label}: ${value}`}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.card, selected ? styles.cardSelected : styles.cardIdle]}>
      <View style={[styles.ring, selected ? styles.ringSelected : styles.ringIdle]} />
      <View style={styles.text}>
        <ThemedText themeColor="inkTertiary" style={styles.label}>
          {label}
        </ThemedText>
        <ThemedText style={styles.value}>{value}</ThemedText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
  },
  cardSelected: {
    borderWidth: 2,
    borderColor: Colors.primary,
    backgroundColor: Colors.primarySoft,
  },
  cardIdle: {
    borderWidth: 1,
    borderColor: Colors.fill,
  },
  ring: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.background,
  },
  ringSelected: {
    borderWidth: 7,
    borderColor: Colors.primary,
  },
  ringIdle: {
    borderWidth: 1.5,
    borderColor: Colors.fill,
  },
  text: {
    flex: 1,
  },
  label: {
    fontSize: 12,
    lineHeight: 18,
  },
  value: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
});
