import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getPendingCount, syncPending } from '@/patient/api/home';
import { getApiBaseUrl } from '@/shared/api/client';
import { logout } from '@/shared/auth/logout';
import { PillButton } from '@/patient/components/pill-button';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { Colors } from '@/shared/constants/theme';

type LogoutSheetProps = {
  visible: boolean;
  onClose: () => void;
};

/**
 * BN-69: the confirmation over BN-66. Signing out wipes the session and the temporary data, so it says how many answers
 * have not been sent yet and offers to send them first. "Vẫn đăng xuất" leaves without sending; "Huỷ" only closes.
 */
export function LogoutSheet({ visible, onClose }: LogoutSheetProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [pending, setPending] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!visible) {
      return;
    }
    // Task 6.4: the waiting answers are mock data, so with the backend `pending` stays null and the sheet has no "chưa đồng bộ" line.
    if (getApiBaseUrl()) {
      return;
    }
    let active = true;
    getPendingCount()
      .then((count) => active && setPending(count))
      .catch(() => active && setPending(0));
    return () => {
      active = false;
    };
  }, [visible]);

  // The sheet stays mounted while closed, so the last failure is cleared when it is closed.
  function close() {
    setError(false);
    onClose();
  }

  async function signOut() {
    await logout();
    close();
    router.replace('/welcome');
  }

  async function handleSyncThenSignOut() {
    setBusy(true);
    setError(false);
    try {
      await syncPending();
      await signOut();
    } catch {
      // Nothing was lost: the answers stay on the phone, so the patient can try again or leave anyway.
      setError(true);
      setBusy(false);
    }
  }

  async function handleSignOutAnyway() {
    setBusy(true);
    await signOut();
  }

  const hasPending = (pending ?? 0) > 0;

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={close}>
      <View style={styles.mask}>
        <View accessibilityViewIsModal style={[styles.sheet, { paddingBottom: 12 + Math.max(insets.bottom, 16) }]}>
          <View style={styles.handle} />
          <ThemedText accessibilityRole="header" style={styles.title}>
            Đăng xuất khỏi app?
          </ThemedText>
          <ThemedText themeColor="textSecondary" style={styles.text}>
            Dữ liệu tạm trên máy sẽ bị xoá.
            {hasPending ? (
              <>
                {' '}
                <ThemedText style={styles.strong}>{pending} câu trả lời chưa đồng bộ</ThemedText> sẽ mất nếu bạn đăng xuất
                bây giờ.
              </>
            ) : null}
          </ThemedText>
          {error ? (
            <ThemedText themeColor="error" style={styles.errorText}>
              Chưa đồng bộ được. Kiểm tra kết nối mạng rồi thử lại, hoặc chọn Vẫn đăng xuất.
            </ThemedText>
          ) : null}
          {hasPending ? (
            <>
              <Button shape="pill" elevated label="Đồng bộ rồi đăng xuất" loading={busy} onPress={handleSyncThenSignOut} />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Vẫn đăng xuất"
                disabled={busy}
                onPress={handleSignOutAnyway}
                style={({ pressed }) => [styles.danger, pressed && styles.pressed]}>
                <ThemedText themeColor="error" style={styles.dangerText}>
                  Vẫn đăng xuất
                </ThemedText>
              </Pressable>
            </>
          ) : (
            <Button shape="pill" elevated label="Đăng xuất" loading={busy} onPress={handleSignOutAnyway} />
          )}
          <PillButton tone="ghost" label="Huỷ" disabled={busy} onPress={close} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  mask: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: Colors.worklistConflictMask,
  },
  sheet: {
    gap: 14,
    paddingTop: 28,
    paddingHorizontal: 24,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    backgroundColor: Colors.background,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    marginTop: -14,
    borderRadius: 2,
    backgroundColor: Colors.tagDefaultBorder,
  },
  title: {
    fontSize: 20,
    lineHeight: 28,
    fontWeight: 600,
  },
  text: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 400,
  },
  strong: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  errorText: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: 400,
  },
  // Ant "danger ghost": red text and border on a clear button.
  danger: {
    height: 52,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: Colors.error,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dangerText: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: 600,
  },
  pressed: {
    opacity: 0.85,
  },
});
