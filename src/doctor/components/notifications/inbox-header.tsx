import { Pressable, StyleSheet, View } from 'react-native';

import { NP } from '@/doctor/components/notifications/notification-palette';
import { ThemedText } from '@/shared/components/themed-text';
import { FontFamily } from '@/shared/constants/theme';

type InboxHeaderProps = {
  /** "Đánh dấu đã đọc": marks every unread notification seen. Disabled when none is left. */
  onMarkAll: () => void;
  canMarkAll: boolean;
};

/** Title row of BS-50: "Thông báo" and the text button "Đánh dấu đã đọc" at the right. */
export function InboxHeader({ onMarkAll, canMarkAll }: InboxHeaderProps) {
  return (
    <View style={styles.row}>
      <ThemedText accessibilityRole="header" style={styles.title}>
        Thông báo
      </ThemedText>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Đánh dấu tất cả thông báo đã đọc"
        accessibilityState={{ disabled: !canMarkAll }}
        disabled={!canMarkAll}
        hitSlop={10}
        onPress={onMarkAll}>
        <ThemedText style={[styles.link, canMarkAll ? styles.linkOn : styles.linkOff]}>Đánh dấu đã đọc</ThemedText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    flex: 1,
    fontFamily: FontFamily.heading,
    fontSize: 30,
    lineHeight: 38,
    fontWeight: 800,
    color: NP.ink,
  },
  link: {
    fontSize: 13.5,
    lineHeight: 20,
    fontWeight: 700,
  },
  linkOn: {
    color: NP.purpleDeep,
    textDecorationLine: 'underline',
    textDecorationColor: NP.linkUnderline,
  },
  linkOff: {
    color: NP.linkDisabled,
  },
});
