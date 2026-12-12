import { Pressable, StyleSheet, View } from 'react-native';

import type { AttentionItem, AttentionTone } from '@/admin/api/overview';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

const TILE: Record<AttentionTone, { background: string; ink: string }> = {
  amber: { background: Colors.warningSoft, ink: Colors.warning },
  red: { background: Colors.errorSoft, ink: Colors.error },
  yellow: { background: Colors.tagGoldBg, ink: Colors.tagGoldText },
  purple: { background: Colors.tagPurpleBg, ink: Colors.tagPurpleText },
};

type AttentionRowProps = {
  item: AttentionItem;
  /** Without it the row is shown but is not a button. */
  onPress?: () => void;
};

/** A line of "Cần xử lý" in AD-10: a tinted tile (a count or an icon), the title, a grey detail and a chevron. */
export function AttentionRow({ item, onPress }: AttentionRowProps) {
  const palette = TILE[item.tone];
  const label = `${item.title}. ${item.detail}`;

  const body = (
    <>
      <View style={[styles.tile, { backgroundColor: palette.background }]}>
        {item.icon ? (
          <AntIcon name={item.icon} size={18} color={palette.ink} />
        ) : (
          <ThemedText style={[styles.count, { color: palette.ink }]}>{item.count}</ThemedText>
        )}
      </View>
      <View style={styles.text}>
        <ThemedText numberOfLines={1} style={styles.title}>
          {item.title}
        </ThemedText>
        <ThemedText numberOfLines={1} themeColor="inkTertiary" style={styles.detail}>
          {item.detail}
        </ThemedText>
      </View>
      <ThemedText themeColor="inkTertiary" style={styles.chevron}>
        ›
      </ThemedText>
    </>
  );

  if (!onPress) {
    return (
      <View accessible accessibilityLabel={label} style={styles.row}>
        {body}
      </View>
    );
  }

  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={styles.row}>
      {body}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSecondary,
  },
  tile: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  count: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 600,
    fontVariant: ['tabular-nums'],
  },
  text: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  title: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 500,
  },
  detail: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 400,
  },
  chevron: {
    fontSize: 20,
    lineHeight: 20,
    fontWeight: 400,
  },
});
