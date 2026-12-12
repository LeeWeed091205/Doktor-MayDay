import { Pressable, StyleSheet, View } from 'react-native';

import type { AnomalyItem, AnomalyTone } from '@/admin/api/overview';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors, Radius } from '@/shared/constants/theme';

const TILE: Record<AnomalyTone, { background: string; ink: string }> = {
  purple: { background: Colors.tagPurpleBg, ink: Colors.tagPurpleText },
  red: { background: Colors.errorSoft, ink: Colors.error },
  amber: { background: Colors.warningSoft, ink: Colors.warning },
  cyan: { background: Colors.tagCyanBg, ink: Colors.tagCyanText },
};

type AnomalyRowProps = {
  item: AnomalyItem;
  /** "Xem" opens the audit log of this alert. While it is missing the word is drawn but is not a button. */
  onView?: () => void;
};

/** A card of AD-14: tinted icon and title, who and when, the handling status and "Xem". */
export function AnomalyRow({ item, onView }: AnomalyRowProps) {
  const palette = TILE[item.tone];

  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <View style={[styles.tile, { backgroundColor: palette.background }]}>
          <AntIcon name={item.icon} size={16} color={palette.ink} />
        </View>
        <ThemedText style={styles.title}>{item.title}</ThemedText>
      </View>
      <ThemedText themeColor="inkSecondary" style={styles.detail}>
        {item.detail}
      </ThemedText>
      <View style={styles.foot}>
        <ThemedText themeColor="inkTertiary" style={styles.status}>
          {item.statusLabel}
        </ThemedText>
        {onView ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Xem: ${item.title}`}
            hitSlop={{ top: 10, bottom: 10, left: 12, right: 8 }}
            onPress={onView}>
            <ThemedText themeColor="primary" style={styles.view}>
              Xem
            </ThemedText>
          </Pressable>
        ) : (
          <ThemedText themeColor="primary" style={styles.view}>
            Xem
          </ThemedText>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Design: radius 16, white, 1 px border, padding 14, gap 8.
  card: {
    gap: 8,
    padding: 14,
    borderRadius: Radius.card,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  tile: {
    width: 32,
    height: 32,
    borderRadius: Radius.iconTile,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    flex: 1,
    minWidth: 0,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  // Design: indented 42 (tile 32 + gap 10) and pulled up 6 to sit close to the title.
  detail: {
    marginTop: -6,
    paddingLeft: 42,
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 400,
  },
  foot: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingLeft: 42,
  },
  status: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 600,
  },
  view: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 600,
  },
});
