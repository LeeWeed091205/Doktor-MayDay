import { Pressable, StyleSheet, View } from 'react-native';

import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

/**
 * Orange card at the top of BS-62: system notifications are off. ASSUMPTION [Unverified]: the mock cannot read the
 * real permission, so the card always shows; the soft orange shadow of the design is not drawn.
 */
export function SystemOffCard({ onOpenSettings }: { onOpenSettings: () => void }) {
  return (
    <View style={styles.card}>
      <View style={styles.titleRow}>
        <View style={styles.icon}>
          <AntIcon name="BellOutlined" size={16} color={Colors.warning} />
        </View>
        <ThemedText style={styles.title}>Thông báo hệ thống đang tắt</ThemedText>
      </View>
      <ThemedText themeColor="inkSecondary" style={styles.message}>
        Bạn sẽ không nhận được cảnh báo khẩn khi không mở app. Hộp thư trong app vẫn cập nhật bình thường.
      </ThemedText>
      <Pressable accessibilityRole="link" onPress={onOpenSettings} style={styles.link}>
        <ThemedText themeColor="primary" style={styles.linkText}>
          Mở Cài đặt điện thoại
        </ThemedText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 10,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.warningBorder,
    backgroundColor: Colors.background,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  icon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.warningBorder,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.warningSoft,
  },
  title: {
    flex: 1,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  message: {
    fontSize: 14,
    lineHeight: 21,
  },
  link: {
    minHeight: 32,
    justifyContent: 'center',
  },
  linkText: {
    fontSize: 14,
    lineHeight: 22,
    fontWeight: 600,
  },
});
