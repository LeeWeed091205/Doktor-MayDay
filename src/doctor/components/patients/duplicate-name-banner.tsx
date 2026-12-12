import { StyleSheet, View } from 'react-native';

import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

type DuplicateNameBannerProps = {
  /** How many patients in the results share one name. */
  count: number;
};

/** Amber warning card of BS-20 when several results have the same name. */
export function DuplicateNameBanner({ count }: DuplicateNameBannerProps) {
  return (
    <View accessibilityRole="alert" style={styles.card}>
      <View style={styles.tile}>
        <AntIcon name="WarningFilled" size={16} color={Colors.warning} />
      </View>
      <ThemedText style={styles.text}>
        Có {count} bệnh nhân trùng tên. Kiểm tra năm sinh và số điện thoại trước khi chọn.
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.warningBorder,
    backgroundColor: Colors.background,
    // Design: 0 6px 14px -10px rgba(250,140,22,.18), 0 1px 3px -1px rgba(20,20,60,.05).
    shadowColor: Colors.warning,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
    elevation: 1,
  },
  tile: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.warningBorder,
    backgroundColor: Colors.warningSoft,
  },
  text: {
    flex: 1,
    fontSize: 14,
    lineHeight: 22,
  },
});
