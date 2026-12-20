import { Pressable, StyleSheet, View } from 'react-native';

import type { PatientNotification, PatientNotificationTone } from '@/patient/api/home';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

const TONES: Record<PatientNotificationTone, { background: string; ink: string }> = {
  peach: { background: Colors.peachSoft, ink: Colors.peachInk },
  primary: { background: Colors.primarySoft, ink: Colors.primary },
  success: { background: Colors.successSoft, ink: Colors.success },
  neutral: { background: Colors.fillTertiary, ink: Colors.textSecondary },
};

/**
 * One notification of BN-65: tinted icon tile, title and time, a grey line, and an orange dot while unread. Tapping it marks
 * it read; the bin at the right deletes it.
 */
export function InboxRow({ item, onPress, onDelete }: { item: PatientNotification; onPress?: () => void; onDelete?: () => void }) {
  const tone = TONES[item.tone];
  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${item.unread ? 'Chưa đọc. ' : ''}${item.title}. ${item.body}. ${item.time}`}
        onPress={onPress}
        style={styles.main}>
        <View style={[styles.tile, { backgroundColor: tone.background }]}>
          <AntIcon name={item.icon} size={20} color={tone.ink} />
        </View>
        <View style={styles.text}>
          <View style={styles.top}>
            <ThemedText style={[styles.title, item.unread && styles.titleUnread]}>{item.title}</ThemedText>
            <ThemedText themeColor="inkTertiary" style={styles.time}>
              {item.time}
            </ThemedText>
          </View>
          <ThemedText themeColor="textSecondary" style={styles.body}>
            {item.body}
          </ThemedText>
        </View>
        {item.unread ? <View style={styles.dot} /> : null}
      </Pressable>
      {onDelete ? (
        <Pressable accessibilityRole="button" accessibilityLabel={`Xoá thông báo ${item.title}`} onPress={onDelete} hitSlop={8} style={styles.delete}>
          <AntIcon name="DeleteOutlined" size={18} color={Colors.textSecondary} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSecondary,
  },
  main: {
    flex: 1,
    flexDirection: 'row',
    gap: 12,
  },
  delete: {
    width: 32,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tile: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  top: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  title: {
    flex: 1,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 500,
  },
  titleUnread: {
    fontWeight: 600,
  },
  time: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 400,
  },
  body: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: 400,
  },
  dot: {
    width: 8,
    height: 8,
    marginTop: 6,
    borderRadius: 4,
    backgroundColor: Colors.accent,
  },
});
