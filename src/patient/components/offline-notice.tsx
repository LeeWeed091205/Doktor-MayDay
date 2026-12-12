import { StyleSheet, View } from 'react-native';

import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

type OfflineNoticeProps = {
  title?: string;
  message?: string;
};

/**
 * BN-04: the card on top of the screening while the phone has no network. BN-72 draws the same card over the record steps with
 * its own text, so the text can be replaced.
 */
export function OfflineNotice({
  title = 'Không có kết nối mạng',
  message = 'Sàng lọc vẫn hoạt động. Cuộc gọi cấp cứu dùng sóng điện thoại.',
}: OfflineNoticeProps) {
  return (
    <View accessibilityRole="alert" style={styles.card}>
      <View style={styles.tile}>
        <AntIcon name="WifiOutlined" size={16} color={Colors.warning} />
      </View>
      <View style={styles.text}>
        <ThemedText style={styles.title}>{title}</ThemedText>
        <ThemedText themeColor="inkSecondary" style={styles.message}>
          {message}
        </ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.warningBorder,
    backgroundColor: Colors.background,
    // Design: 0 6px 14px -10px rgba(250,140,22,.18), 0 1px 3px -1px rgba(20,20,60,.05).
    shadowColor: Colors.worklistPendingDot,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 6,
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
  },
  title: {
    fontSize: 14,
    lineHeight: 22,
    fontWeight: 600,
  },
  message: {
    fontSize: 13,
    lineHeight: 19,
  },
});
