import { StyleSheet, View } from 'react-native';

import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

type NotOnServerProps = {
  title?: string;
  message?: string;
};

const DEFAULT_TITLE = 'Chức năng này chưa có trên máy chủ';
const DEFAULT_MESSAGE = 'Máy chủ chưa có dữ liệu cho màn này. Bản chạy không có máy chủ vẫn hiện dữ liệu mẫu để xem giao diện.';

/**
 * Shown in place of a screen whose data only exists as a mock, when the app runs against the backend: mock data must not
 * be mixed with real data. Used by every role (admin task 6.14, patient task 6.4); each role wraps it in its own header.
 */
export function NotOnServer({ title = DEFAULT_TITLE, message = DEFAULT_MESSAGE }: NotOnServerProps) {
  return (
    <View accessibilityRole="summary" style={styles.block}>
      <View style={styles.tile}>
        <AntIcon name="InfoCircleOutlined" size={32} color={Colors.primary} />
      </View>
      <ThemedText accessibilityRole="header" style={styles.title}>
        {title}
      </ThemedText>
      <ThemedText themeColor="textSecondary" style={styles.message}>
        {message}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  block: {
    alignItems: 'center',
    gap: 12,
    paddingTop: 48,
    paddingHorizontal: 32,
  },
  tile: {
    width: 72,
    height: 72,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primarySoft,
  },
  title: {
    fontSize: 18,
    lineHeight: 26,
    fontWeight: 600,
    textAlign: 'center',
  },
  message: {
    maxWidth: 300,
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
  },
});
