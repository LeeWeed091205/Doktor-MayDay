import { StyleSheet, View } from 'react-native';

import type { NotificationLevel, NotificationStatus } from '@/doctor/api/notifications';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

type TagStyle = { label: string; background: string; border: string; text: string };

/** Ant Design preset tags the design uses: red for "Chưa xem", green for "Đã xử trí", gold or default for "Đã xem". */
function tagFor(status: NotificationStatus, level: NotificationLevel): TagStyle {
  if (status === 'unseen') {
    return { label: 'Chưa xem', background: Colors.errorSoft, border: Colors.tagRedBorder, text: Colors.error };
  }
  if (status === 'handled') {
    return { label: 'Đã xử trí', background: Colors.successSoft, border: Colors.tagSuccessBorder, text: Colors.success };
  }
  if (level === 'review') {
    return { label: 'Đã xem', background: Colors.tagGoldBg, border: Colors.tagGoldBorder, text: Colors.tagGoldText };
  }
  return { label: 'Đã xem', background: Colors.fillQuaternary, border: Colors.tagDefaultBorder, text: Colors.text };
}

/** Text of the status tag, for accessibility labels. */
export function statusLabel(status: NotificationStatus, level: NotificationLevel): string {
  return tagFor(status, level).label;
}

/** Status tag of a notification: "Chưa xem" / "Đã xem" / "Đã xử trí" (22 px tall, as the Ant Design Tag). */
export function NotificationStatusTag({ status, level }: { status: NotificationStatus; level: NotificationLevel }) {
  const tag = tagFor(status, level);
  return (
    <View style={[styles.tag, { backgroundColor: tag.background, borderColor: tag.border }]}>
      <ThemedText style={[styles.text, { color: tag.text }]}>{tag.label}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: {
    height: 22,
    paddingHorizontal: 7,
    borderRadius: 4,
    borderWidth: 1,
    justifyContent: 'center',
  },
  text: {
    fontSize: 12,
    lineHeight: 20,
  },
});
