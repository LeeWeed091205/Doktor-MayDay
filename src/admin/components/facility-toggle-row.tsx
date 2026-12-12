import { StyleSheet, Switch, View } from 'react-native';

import type { RuleFacility } from '@/admin/api/rules';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

type FacilityToggleRowProps = {
  facility: RuleFacility;
  /** Called with the value the user asked for; the row keeps showing `facility.enabled` until the data changes. */
  onToggle: (next: boolean) => void;
  disabled?: boolean;
};

/** A facility of AD-41: green bank tile, name, status in words, and a switch. */
export function FacilityToggleRow({ facility, onToggle, disabled = false }: FacilityToggleRowProps) {
  return (
    <View style={styles.row}>
      <View style={styles.tile}>
        <AntIcon name="BankOutlined" size={18} color={Colors.success} />
      </View>
      <View style={styles.text}>
        <ThemedText numberOfLines={1} style={styles.name}>
          {facility.name}
        </ThemedText>
        <ThemedText numberOfLines={1} themeColor="inkTertiary" style={styles.status}>
          {facility.statusLabel}
        </ThemedText>
      </View>
      <Switch
        accessibilityLabel={`${facility.name}, ${facility.statusLabel}`}
        value={facility.enabled}
        disabled={disabled}
        onValueChange={onToggle}
        trackColor={{ false: Colors.tagDefaultBorder, true: Colors.primary }}
        thumbColor={Colors.background}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  // Design: min height 60, gap 12, a 1 px line under the row.
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 60,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSecondary,
  },
  tile: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.successSoft,
  },
  text: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  name: {
    fontSize: 15,
    fontWeight: 500,
  },
  status: {
    fontSize: 12,
    lineHeight: 18,
  },
});
