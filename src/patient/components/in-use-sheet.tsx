import { Modal, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PatientUserIllustration } from '@/patient/components/illustrations/patient-user';
import { PillButton } from '@/patient/components/pill-button';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { Colors } from '@/shared/constants/theme';

type InUseSheetProps = {
  visible: boolean;
  onSignIn: () => void;
  onOtherNumber: () => void;
};

/**
 * BN-12: the popup over BN-11 when the phone number already belongs to a record. It says so and offers the OTP sign-in; it
 * never shows the name or any data of that record.
 */
export function InUseSheet({ visible, onSignIn, onOtherNumber }: InUseSheetProps) {
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={onOtherNumber}>
      <View style={styles.mask}>
        <View accessibilityViewIsModal style={[styles.sheet, { paddingBottom: 12 + Math.max(insets.bottom, 16) }]}>
          <View pointerEvents="none" style={styles.picture}>
            <PatientUserIllustration size={180} />
          </View>
          <View style={styles.handle} />
          <ThemedText accessibilityRole="header" style={styles.title}>
            Số điện thoại này đã gắn với một hồ sơ
          </ThemedText>
          <ThemedText themeColor="inkSecondary" style={styles.text}>
            Để bảo vệ thông tin, hãy đăng nhập bằng mã OTP gửi tới số này để tiếp tục hồ sơ đó.
          </ThemedText>
          <Button shape="pill" label="Đăng nhập bằng số này" onPress={onSignIn} />
          <PillButton tone="ghost" label="Dùng số khác" onPress={onOtherNumber} />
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
  picture: {
    alignSelf: 'center',
    marginTop: -120,
    shadowColor: Colors.illustrationShadow,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    marginTop: -4,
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
});
