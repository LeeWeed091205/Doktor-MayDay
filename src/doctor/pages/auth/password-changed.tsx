import { useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AuthHeader } from '@/shared/components/auth/auth-header';
import { PatientPermissionIllustration } from '@/shared/components/auth/illustrations/patient-permission';
import { SkeletonBackdrop } from '@/shared/components/auth/skeleton-backdrop';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { Colors } from '@/shared/constants/theme';

/** `?role=admin` (the admin's change of password, task 6.12) leads to the admin sign-in; anything else to /login. */
export default function PasswordChangedScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { role } = useLocalSearchParams<{ role?: string }>();
  const signIn = role === 'admin' ? '/admin/login' : '/login';

  return (
    <AuthBackground>
      <View style={{ paddingTop: insets.top }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <AuthHeader title="Đặt mật khẩu mới" />
      </View>
      <SkeletonBackdrop variant="form" />

      <View style={styles.mask}>
        <View accessibilityViewIsModal style={styles.dialog}>
          <View pointerEvents="none" style={styles.art}>
            <PatientPermissionIllustration size={180} />
          </View>
          <ThemedText accessibilityRole="header" themeColor="primary" style={styles.title}>
            Đã đổi mật khẩu
          </ThemedText>
          <ThemedText themeColor="inkSecondary" style={styles.message}>
            Các phiên đăng nhập khác đã được đăng xuất. Hãy đăng nhập lại bằng mật khẩu mới.
          </ThemedText>
          <View style={styles.action}>
            <Button shape="pill" label="Về màn đăng nhập" onPress={() => router.replace(signIn)} />
          </View>
        </View>
      </View>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  mask: {
    ...StyleSheet.absoluteFill,
    backgroundColor: Colors.mask,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
  },
  dialog: {
    alignSelf: 'stretch',
    alignItems: 'center',
    gap: 16,
    paddingTop: 40,
    paddingHorizontal: 28,
    paddingBottom: 32,
    borderRadius: 24,
    backgroundColor: Colors.background,
  },
  art: {
    marginTop: -118,
    marginBottom: -10,
    transform: [{ rotate: '-10deg' }],
  },
  title: {
    marginTop: 16,
    fontSize: 24,
    lineHeight: 32,
    fontWeight: 600,
    textAlign: 'center',
  },
  message: {
    fontSize: 16,
    lineHeight: 24,
    textAlign: 'center',
  },
  action: {
    alignSelf: 'stretch',
    marginTop: 8,
  },
});
