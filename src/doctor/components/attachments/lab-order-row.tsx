import { Pressable, StyleSheet, View } from 'react-native';

import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

type LabOrderRowProps = {
  name: string;
  /** "Đặc biệt", "Thường quy" or "Chẩn đoán hình ảnh". */
  groupLabel: string;
  checked: boolean;
  /** A test already ordered for this record: shown ticked and dimmed, not pressable. */
  locked?: boolean;
  onToggle: () => void;
};

/**
 * One test of the BS-37 list: a 22 px check box (radius 6), the name and its group. ASSUMPTION [Unverified]: the
 * unchecked box border is the Ant Design v5 default border colour, approximated by `fill`; the design does not state it.
 */
export function LabOrderRow({ name, groupLabel, checked, locked = false, onToggle }: LabOrderRowProps) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={`${name}, ${groupLabel}`}
      accessibilityState={{ checked, disabled: locked }}
      disabled={locked}
      onPress={onToggle}
      style={[styles.row, locked && styles.locked]}>
      <View style={[styles.box, checked ? styles.boxChecked : styles.boxIdle]}>
        {checked ? <AntIcon name="CheckOutlined" size={14} color={Colors.onPrimary} /> : null}
      </View>
      <ThemedText style={styles.name}>{name}</ThemedText>
      <ThemedText themeColor="inkTertiary" style={styles.group}>
        {groupLabel}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 46,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSecondary,
  },
  locked: {
    opacity: 0.4,
  },
  box: {
    width: 22,
    height: 22,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxChecked: {
    backgroundColor: Colors.primary,
  },
  boxIdle: {
    backgroundColor: Colors.background,
    borderWidth: 1.5,
    borderColor: Colors.fill,
  },
  name: {
    flex: 1,
    fontSize: 15,
    lineHeight: 22,
  },
  group: {
    fontSize: 12,
    lineHeight: 18,
  },
});
