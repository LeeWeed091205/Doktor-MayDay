import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { NP } from '@/doctor/components/notifications/notification-palette';
import { ThemedText } from '@/shared/components/themed-text';

/** A titled group of cards ("Hôm nay", "Trước đó"). Nothing at all, title included, when it has no card. */
export function NotificationGroup({ title, count, children }: { title: string; count: number; children: ReactNode }) {
  if (count === 0) {
    return null;
  }
  return (
    <View style={styles.group}>
      <ThemedText accessibilityRole="header" style={styles.title}>
        {title.toUpperCase()}
      </ThemedText>
      <View style={styles.list}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  group: {
    gap: 10,
  },
  title: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 700,
    letterSpacing: 0.72,
    color: NP.textMuted,
  },
  list: {
    gap: 10,
  },
});
