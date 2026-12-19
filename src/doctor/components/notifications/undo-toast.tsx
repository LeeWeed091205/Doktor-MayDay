import { Pressable, StyleSheet, View } from 'react-native';

import { NP } from '@/doctor/components/notifications/notification-palette';
import { ThemedText } from '@/shared/components/themed-text';

/** "Đã xoá thông báo · Hoàn tác": a dark toast on a hard 3 px edge. The screen hides it after about 5 s. */
export function UndoToast({ onUndo }: { onUndo: () => void }) {
  return (
    <View accessibilityLiveRegion="polite" accessibilityRole="alert" style={styles.edge}>
      <View style={styles.toast}>
        <ThemedText style={styles.text}>Đã xoá thông báo</ThemedText>
        <ThemedText style={styles.text}>·</ThemedText>
        <Pressable accessibilityRole="button" accessibilityLabel="Hoàn tác xoá thông báo" hitSlop={10} onPress={onUndo}>
          <ThemedText style={styles.undo}>Hoàn tác</ThemedText>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  edge: {
    borderRadius: 14,
    paddingBottom: 3,
    backgroundColor: NP.toastEdge,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: NP.toast,
  },
  text: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 600,
    color: '#FFFFFF',
  },
  undo: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 700,
    color: NP.undo,
  },
});
