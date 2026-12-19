import { Pressable, StyleSheet, View } from 'react-native';

import type { NotificationItem } from '@/doctor/api/notifications';
import { NP } from '@/doctor/components/notifications/notification-palette';
import { NotificationSticker, stickerKind } from '@/doctor/components/notifications/notification-sticker';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';

type NotificationCardProps = {
  item: NotificationItem;
  /** Pressing the card; absent when there is nothing to do (a read notification with no detail). */
  onPress?: () => void;
  onDelete: () => void;
};

/**
 * One notification: a flat 18 px card with a picture, the level tag, title, body and "source · time". An unread card has
 * a pale warm fill, an orange edge and bar, and the words "Chưa xem" (the state is never told by colour alone). The delete
 * button is a sibling of the card button, not inside it, so the two never share a press.
 */
export function NotificationCard({ item, onPress, onDelete }: NotificationCardProps) {
  const alert = item.level !== 'info';
  const levelLabel = alert ? 'Cảnh báo' : 'Thông tin';
  const label = `${item.unread ? 'Chưa xem. ' : ''}${item.title}. ${item.body ?? ''} ${item.sourceTime}`.trim();

  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled: !onPress }}
        disabled={!onPress}
        onPress={onPress}
        style={({ pressed }) => [styles.card, item.unread && styles.unread, pressed && styles.pressed]}>
        {item.unread ? <View pointerEvents="none" style={styles.bar} /> : null}
        <NotificationSticker kind={stickerKind(item.type)} read={!item.unread} />
        <View style={styles.body}>
          <View style={styles.tagRow}>
            <View style={[styles.level, alert ? styles.levelAlert : styles.levelInfo]}>
              <ThemedText style={[styles.levelText, { color: alert ? NP.orangeText : NP.purpleDeep }]}>{levelLabel}</ThemedText>
            </View>
            {item.unread ? (
              <View style={styles.unreadTag}>
                <View style={styles.dot} />
                <ThemedText style={styles.unreadText}>Chưa xem</ThemedText>
              </View>
            ) : null}
          </View>
          <ThemedText style={[styles.title, { fontWeight: item.unread ? 800 : 600 }]}>{item.title}</ThemedText>
          {item.body ? <ThemedText style={styles.text}>{item.body}</ThemedText> : null}
          <ThemedText style={styles.meta}>
            {item.source} · {item.sourceTime}
          </ThemedText>
        </View>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Xoá thông báo ${item.title}`}
        onPress={onDelete}
        style={({ pressed }) => [styles.delete, pressed && styles.deletePressed]}>
        {({ pressed }) => <AntIcon name="DeleteOutlined" size={16} color={pressed ? NP.deleteInk : NP.textMuted} />}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    gap: 12,
    paddingTop: 16,
    paddingRight: 12,
    paddingBottom: 14,
    paddingLeft: 16,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: NP.cardBorder,
    backgroundColor: '#FFFFFF',
  },
  unread: {
    borderColor: NP.orangeBorder,
    backgroundColor: NP.unreadFill,
  },
  pressed: {
    borderColor: NP.purpleBorder,
  },
  // 4 px orange bar on the left edge, 18 px from the top and the bottom.
  bar: {
    position: 'absolute',
    left: 0,
    top: 18,
    bottom: 18,
    width: 4,
    borderTopRightRadius: 4,
    borderBottomRightRadius: 4,
    backgroundColor: NP.orange,
  },
  body: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  // The right padding keeps the tags and the title clear of the delete button.
  tagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingRight: 38,
  },
  level: {
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: 6,
    borderWidth: 1,
  },
  levelInfo: {
    backgroundColor: NP.purpleSoft,
    borderColor: NP.purpleBorder,
  },
  levelAlert: {
    backgroundColor: NP.orangeSoft,
    borderColor: NP.orangeBorder,
  },
  levelText: {
    fontSize: 11.5,
    lineHeight: 16,
    fontWeight: 700,
  },
  unreadTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: NP.orange,
  },
  unreadText: {
    fontSize: 11.5,
    lineHeight: 16,
    fontWeight: 700,
    color: NP.orangeText,
  },
  title: {
    paddingRight: 38,
    fontSize: 16,
    lineHeight: 22,
    color: NP.ink,
  },
  text: {
    fontSize: 14,
    lineHeight: 20,
    color: NP.textSoft,
  },
  meta: {
    fontSize: 12.5,
    lineHeight: 18,
    color: NP.textMuted,
  },
  delete: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: NP.chipBorder,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  deletePressed: {
    borderColor: NP.deleteHover,
  },
});
