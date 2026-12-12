import { StyleSheet, View } from 'react-native';

import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

type ConflictNoticeProps = {
  /** Start and end of the offline period: "09:48" and "09:58". */
  offlineFrom: string;
  offlineTo: string;
  /** Number of fields changed on the server in the meantime. */
  count: number;
};

/**
 * Orange card at the top of BS-44. ASSUMPTION [Unverified]: the soft orange shadow of the design is not drawn (a known
 * deviation, as on BS-62 and BS-63).
 */
export function ConflictNotice({ offlineFrom, offlineTo, count }: ConflictNoticeProps) {
  return (
    <View style={styles.card}>
      <View style={styles.icon}>
        <AntIcon name="SyncOutlined" size={16} color={Colors.warning} />
      </View>
      <ThemedText style={styles.text}>
        Bạn đã sửa khi mất mạng ({offlineFrom}–{offlineTo}). Trong lúc đó có {count} trường được cập nhật trên máy chủ.
        Chọn bản giữ lại cho từng trường.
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
  text: {
    flex: 1,
    fontSize: 13,
    lineHeight: 20,
  },
});
