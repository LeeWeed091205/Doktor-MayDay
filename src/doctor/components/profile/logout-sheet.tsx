import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { Colors } from '@/shared/constants/theme';

type LogoutSheetProps = {
  loading: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

/**
 * BS-63: bottom sheet over a dimmed screen asking the doctor to confirm signing out. The unsynced-draft warning is a
 * fixed line of the design: no draft count exists in the mock data yet (the sync phase is not built).
 * ASSUMPTION [Unverified]: the card's soft orange shadow is not drawn (a known deviation).
 */
export function LogoutSheet({ loading, onCancel, onConfirm }: LogoutSheetProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.overlay}>
      <View accessibilityViewIsModal style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) + 18 }]}>
        <View style={styles.handle} />
        <ThemedText accessibilityRole="header" style={styles.title}>
          Đăng xuất
        </ThemedText>
        <View style={styles.divider} />
        <ThemedText style={styles.message}>
          Bạn muốn đăng xuất khỏi DR MAYDAY? Dữ liệu bệnh án lưu tạm trên máy sẽ bị xoá.
        </ThemedText>

        <View style={styles.warning}>
          <View style={styles.warningIcon}>
            <AntIcon name="SyncOutlined" size={16} color={Colors.warning} />
          </View>
          <ThemedText style={styles.warningText}>
            1 bản nháp chưa đồng bộ (HS-2026-00398). Kết nối mạng để đồng bộ trước khi đăng xuất.
          </ThemedText>
        </View>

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
