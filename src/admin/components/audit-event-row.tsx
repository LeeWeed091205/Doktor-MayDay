import { Pressable, StyleSheet, View } from 'react-native';

import type { AuditAction, AuditEvent } from '@/admin/api/audit';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors, Radius } from '@/shared/constants/theme';

type TagPalette = { background: string; border: string; text: string };

// The tags of AD-50: Ant Design preset tags, one hue per action. "Xoá" is not drawn in the design: ASSUMPTION it shares the
// red of "Khoá", the other action that takes something away.
const RED: TagPalette = { background: Colors.errorSoft, border: Colors.tagRedBorder, text: Colors.error };

const TAG: Record<AuditAction, TagPalette> = {
  Tạo: { background: Colors.successSoft, border: Colors.tagSuccessBorder, text: Colors.success },
  Sửa: { background: Colors.tagGoldBg, border: Colors.tagGoldBorder, text: Colors.tagGoldText },
  Xoá: RED,
  'Xem PII': { background: Colors.tagPurpleBg, border: Colors.tagPurpleBorder, text: Colors.tagPurpleText },
  Xuất: { background: Colors.tagCyanBg, border: Colors.tagCyanBorder, text: Colors.tagCyanText },
  'Xuất bản': { background: Colors.tagProcessingBg, border: Colors.tagProcessingBorder, text: Colors.info },
  Khoá: RED,
};

/** The coloured word for an action ("Sửa", "Xem PII"...). The word carries the meaning, the colour only helps. */
export function AuditActionTag({ action }: { action: AuditAction }) {
  const palette = TAG[action];

  return (
    <View style={[styles.tag, { backgroundColor: palette.background, borderColor: palette.border }]}>
      <ThemedText style={[styles.tagText, { color: palette.text }]}>{action}</ThemedText>
    </View>
  );
}

type AuditEventRowProps = {
  event: AuditEvent;
  onPress: () => void;
};

/** A row of AD-50: time, action tag with the actor, and the target of the event. */
export function AuditEventRow({ event, onPress }: AuditEventRowProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${event.time}, ${event.action}, ${event.actor}, ${event.target}`}
      onPress={onPress}
      style={styles.row}>
      <ThemedText themeColor="inkTertiary" style={styles.time}>
        {event.time}
      </ThemedText>
      <View style={styles.body}>
        <View style={styles.head}>
          <AuditActionTag action={event.action} />
          <ThemedText numberOfLines={1} style={styles.actor}>
            {event.actor}
          </ThemedText>
        </View>
        <ThemedText numberOfLines={1} themeColor="inkSecondary" style={styles.target}>
          {event.target}
        </ThemedText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // Design: gap 12, padding 12 0, 1 px line under the row.
  row: {
    flexDirection: 'row',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSecondary,
  },
  time: {
    width: 40,
    paddingTop: 3,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 400,
    fontVariant: ['tabular-nums'],
  },
  body: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  actor: {
    flexShrink: 1,
    fontSize: 14,
    lineHeight: 22,
    fontWeight: 600,
  },
  target: {
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 400,
  },
  // Design: Ant Design tag, 22 px high, padding 0 7, radius 4, 12/20.
  tag: {
    height: 22,
    paddingHorizontal: 7,
    borderRadius: Radius.tag,
    borderWidth: 1,
    justifyContent: 'center',
  },
  tagText: {
    fontSize: 12,
    lineHeight: 20,
    fontWeight: 400,
  },
});
