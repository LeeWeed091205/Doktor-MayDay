import { StyleSheet, View } from 'react-native';

import type { NotificationFilterValue } from '@/doctor/components/notifications/notification-filters';
import { NP } from '@/doctor/components/notifications/notification-palette';
import { NotificationEmptyIllustration } from '@/shared/components/illustrations/notification-empty';
import { ThemedText } from '@/shared/components/themed-text';

const COPY: Record<NotificationFilterValue, { title: string; text: string }> = {
  all: { title: 'Chưa có thông báo', text: 'Thông báo về lịch khám, kết quả và hồ sơ sẽ hiện ở đây.' },
  alerts: { title: 'Không có cảnh báo', text: 'Cảnh báo về hồ sơ cần xử lý gấp sẽ hiện ở đây.' },
  unread: { title: 'Bạn đã xem hết', text: 'Thông báo mới sẽ hiện ở đây.' },
};

/** Empty inbox or empty filter: a white box with a dashed edge, the mailbox picture and the words of the filter. */
export function EmptyNotifications({ filter }: { filter: NotificationFilterValue }) {
  const copy = COPY[filter];
  return (
    <View accessibilityLiveRegion="polite" style={styles.box}>
      <NotificationEmptyIllustration size={150} />
      <ThemedText style={styles.title}>{copy.title}</ThemedText>
      <ThemedText style={styles.text}>{copy.text}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    alignItems: 'center',
    gap: 6,
    paddingVertical: 24,
    paddingHorizontal: 20,
    borderRadius: 18,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: NP.purpleBorder,
    backgroundColor: '#FFFFFF',
  },
  title: {
    fontSize: 17,
    lineHeight: 24,
    fontWeight: 700,
    color: NP.ink,
  },
  text: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    color: NP.textSoft,
  },
});
