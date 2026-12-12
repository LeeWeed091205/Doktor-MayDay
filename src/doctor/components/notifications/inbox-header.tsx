import { StyleSheet, View } from 'react-native';

import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors, FontFamily } from '@/shared/constants/theme';

/**
 * Title row of BS-50: "Thông báo" and two icons. Both icons are display only: the design has no filter sheet, and the
 * notification settings screen belongs to the profile phase (BS-63).
 */
export function InboxHeader() {
  return (
    <View style={styles.row}>
      <ThemedText accessibilityRole="header" style={styles.title}>
        Thông báo
      </ThemedText>
      <View accessible accessibilityLabel="Lọc thông báo" style={styles.icon}>
        <AntIcon name="FilterOutlined" size={22} color={Colors.text} />
      </View>
      <View accessible accessibilityLabel="Cài đặt thông báo" style={styles.icon}>
        <AntIcon name="SettingOutlined" size={22} color={Colors.text} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    flex: 1,
    fontFamily: FontFamily.heading,
    fontSize: 26,
    lineHeight: 34,
    fontWeight: 700,
  },
  icon: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
