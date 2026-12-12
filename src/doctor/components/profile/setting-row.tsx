import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

import { SettingSwitch } from '@/shared/components/profile/setting-switch';

type SettingRowProps = {
  title: string;
  subtitle?: string;
  checked: boolean;
  locked: boolean;
  /** Bottom line, on every row of "LOẠI THÔNG BÁO" except the last and on none of "RIÊNG TƯ". */
  divider?: boolean;
  onChange: (checked: boolean) => void;
};

/** One row of BS-62: title and optional subtitle on the left, switch on the right. */
export function SettingRow({ title, subtitle, checked, locked, divider = false, onChange }: SettingRowProps) {
  return (
    <View style={[styles.row, divider && styles.divider]}>
      <View style={styles.text}>
        <ThemedText style={styles.title}>{title}</ThemedText>
        {subtitle ? (
          <ThemedText themeColor="inkTertiary" style={styles.subtitle}>
            {subtitle}
          </ThemedText>
        ) : null}
      </View>
      <SettingSwitch accessibilityLabel={title} checked={checked} disabled={locked} onChange={onChange} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 60,
  },
  divider: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSecondary,
  },
  text: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    lineHeight: 24,
  },
  subtitle: {
    fontSize: 13,
    lineHeight: 20,
  },
});
