import { Modal, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { Colors } from '@/shared/constants/theme';

type LogoutSheetProps = {
  loading: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

/**
 * BS-63: bottom sheet over a dimmed screen asking the doctor to confirm signing out. The design's "1 bản nháp chưa đồng bộ"
 * warning was removed: it was a fixed line of sample data, and the app keeps no local drafts (the sync phase is not built).
 * It is a `Modal`, so the dimmed layer also covers the tab bar, which belongs to the navigator and not to the screen.
 */
export function LogoutSheet({ loading, onCancel, onConfirm }: LogoutSheetProps) {
  const insets = useSafeAreaInsets();

  return (
    <Modal transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={onCancel}>
    <View style={styles.overlay}>
      <View accessibilityViewIsModal style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) + 18 }]}>
        <View style={styles.handle} />
        <ThemedText accessibilityRole="header" style={styles.title}>
          Đăng xuất
        </ThemedText>
        <View style={styles.divider} />
        <ThemedText style={styles.message}>Bạn muốn đăng xuất khỏi DR MAYDAY?</ThemedText>

        <View style={styles.actions}>
          <View style={styles.action}>
            <Button label="Huỷ" variant="secondary" size="cta" shape="pill" disabled={loading} onPress={onCancel} />
          </View>
          <View style={styles.action}>
            <Button
              label="Đăng xuất"
              variant="destructive"
              size="cta"
              shape="pill"
              loading={loading}
              onPress={onConfirm}
            />
          </View>
        </View>
      </View>
    </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'flex-end',
    backgroundColor: Colors.mask,
  },
  sheet: {
    gap: 16,
    paddingTop: 12,
    paddingHorizontal: 24,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    backgroundColor: Colors.background,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.fill,
  },
  title: {
    color: Colors.error,
    fontSize: 20,
    lineHeight: 28,
    fontWeight: 600,
    textAlign: 'center',
  },
  divider: {
    borderTopWidth: 1,
    borderTopColor: Colors.borderSecondary,
  },
  message: {
    fontSize: 16,
    lineHeight: 24,
    textAlign: 'center',
  },
  warning: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.warningBorder,
    backgroundColor: Colors.background,
  },
  warningIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.warningBorder,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.warningSoft,
  },
  warningText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 21,
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
  },
  action: {
    flex: 1,
  },
});
