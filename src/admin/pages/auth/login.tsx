import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Dimensions, Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { adminLogin } from '@/admin/api/auth';
import { AuthError } from '@/doctor/api/auth';
import { resetNotice, type ResetNotice } from '@/shared/auth/reset-error';
import { saveSession } from '@/shared/auth/session';
import { AdminNoBgIllustration } from '@/admin/components/illustrations/admin-nobg';
import { AuthInput } from '@/shared/components/auth/auth-input';
import { AuthNoticeCard } from '@/shared/components/auth/auth-notice-card';
import { MicroscopeIllustration } from '@/shared/components/auth/illustrations/microscope';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { MedicalRecordIllustration } from '@/shared/components/worklist/illustrations/medical-record';
import { Colors, FontFamily } from '@/shared/constants/theme';

// The figure is not drawn while the keyboard is up, so the sheet gets the room (same rule as the doctor sign-in). A keyboard
// counts as "up" only when it takes real room (over a fifth of the screen): with a hardware keyboard Android still sends the
// show event, with a tiny or zero height, and hiding the figure then would leave the head empty although nothing covers it.
const KEYBOARD_MIN_SCREEN_FRACTION = 0.2;

function useKeyboardVisible() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const ios = Platform.OS === 'ios';
    const show = Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', (event) =>
      setVisible(event.endCoordinates.height > Dimensions.get('window').height * KEYBOARD_MIN_SCREEN_FRACTION),
    );
    const hide = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () => setVisible(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  return visible;
}

// Copy drafted by the agent: the design has no failure state for AD-01. Needs designer sign-off.
function noticeFor(error: unknown): ResetNotice {
  if (error instanceof AuthError) {
    if (error.kind === 'locked') {
      return { title: 'Tài khoản đã bị khoá tạm thời', message: 'Thử lại sau 15 phút.' };
    }
    if (error.kind === 'wrong_role') {
      return { title: 'Tài khoản này không phải tài khoản quản trị', message: 'Bác sĩ và bệnh nhân đăng nhập trong ứng dụng chính.' };
    }
    return {
      title: 'Tên đăng nhập hoặc mật khẩu chưa đúng',
      // The backend has no attempt counter, so the count is shown only when the mock gives one.
      message: error.attemptsLeft === undefined ? 'Kiểm tra lại rồi thử lần nữa.' : `Còn ${error.attemptsLeft} lần thử.`,
    };
  }
  return resetNotice(error, 'Không thể đăng nhập');
}

/**
 * AD-01: admin sign-in, step 1 of 2 (the 2FA code is `two-factor.tsx`). Its own screen, not the shared `UnifiedLogin`: the admin
 * has no role tab and no "remember me" (the design draws none). With the mock the session is saved only after the 2FA step;
 * with the backend, which has no 2FA, it is saved here.
 */
export default function AdminLoginScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const keyboardVisible = useKeyboardVisible();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<ResetNotice | null>(null);
  const [wrongPassword, setWrongPassword] = useState(false);

  const canSubmit = username.trim().length > 0 && password.length > 0;

  async function handleSubmit() {
    setLoading(true);
    setNotice(null);
    setWrongPassword(false);
    try {
      const result = await adminLogin(username, password);
      if (result.kind === 'two_factor') {
        router.push({ pathname: '/admin/two-factor', params: { username } });
        return;
      }
      // The backend has no 2FA, so its session comes here. Kept in memory only, as after the 2FA step.
      await saveSession(result.session, false);
      if (router.canDismiss()) {
        router.dismissAll();
      }
      router.replace('/admin/overview');
    } catch (error) {
      setNotice(noticeFor(error));
      setWrongPassword(error instanceof AuthError && error.kind === 'invalid_credentials');
    } finally {
      setLoading(false);
    }
  }

  return (
    // Expo docs (keyboard-handling): Android is edge-to-edge, so set `behavior` or the fields and button stay under the keyboard.
    // `enabled` follows the same "a real keyboard is up" rule: with a hardware keyboard the padding would otherwise add a strip of
    // the coral background under the sheet.
    <KeyboardAvoidingView behavior="padding" enabled={keyboardVisible} style={styles.root}>
      {/* While the keyboard is up the figure is hidden, so the big purple circle and the floating art go with it: left behind,
          they would be an empty purple blob (and the art would float over nothing). */}
      {keyboardVisible ? null : <View pointerEvents="none" style={styles.bigCircle} />}
      <View pointerEvents="none" style={styles.softCircle} />
      <View pointerEvents="none" style={styles.ring} />
      <View pointerEvents="none" style={styles.recordArt}>
        <MedicalRecordIllustration size={64} />
      </View>
      {keyboardVisible ? null : (
        <View pointerEvents="none" style={styles.microscopeArt}>
          <MicroscopeIllustration size={60} />
        </View>
      )}

      <Pressable accessible={false} onPress={Keyboard.dismiss} style={styles.top}>
        <View style={[styles.head, { paddingTop: insets.top + 12 }]}>
          <ThemedText themeColor="onPrimary" style={styles.brand}>
            DR MAYDAY · QUẢN TRỊ
          </ThemedText>
          <ThemedText accessibilityRole="header" themeColor="onPrimary" style={styles.hello}>
            Bảng điều hành hệ thống
          </ThemedText>
        </View>
        {keyboardVisible ? null : (
          <View style={styles.figureArea}>
            <View style={styles.figure}>
              <AdminNoBgIllustration size={230} />
            </View>
          </View>
        )}
      </Pressable>

      <View style={styles.sheet}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.sheetContent, { paddingBottom: Math.max(insets.bottom, 16) }]}>
          <View style={styles.titles}>
            <ThemedText style={styles.sheetTitle}>Đăng nhập quản trị</ThemedText>
            <ThemedText themeColor="inkSecondary" style={styles.sheetSub}>
              Bệnh viện Da liễu Trung ương
            </ThemedText>
          </View>

          {notice ? (
            <AuthNoticeCard tone="error" icon="CloseCircleFilled" title={notice.title} message={notice.message} />
          ) : null}

          <AuthInput
            accessibilityLabel="Tên đăng nhập"
            prefixIcon="UserOutlined"
            placeholder="Tên đăng nhập"
            value={username}
            onChangeText={setUsername}
            autoCapitalize="none"
            autoComplete="username"
            autoCorrect={false}
          />
          {/* ASSUMPTION: the design shows this field filled ("admin2026") and gives no placeholder; "Mật khẩu" follows the doctor sign-in. */}
          <AuthInput
            accessibilityLabel="Mật khẩu"
            prefixIcon="LockOutlined"
            secureToggle
            placeholder="Mật khẩu"
            value={password}
            onChangeText={setPassword}
            autoCapitalize="none"
            autoComplete="current-password"
            status={wrongPassword ? 'error' : undefined}
          />

          {/* ASSUMPTION: the design links "Quên mật khẩu?" to AD-03, which has no markup, so there is no target yet. The
              doctor's /forgot-password is another flow and is not used. */}
          <View style={styles.forgotRow}>
            <ThemedText themeColor="primary" style={styles.forgot}>
              Quên mật khẩu?
            </ThemedText>
          </View>

          <Button shape="pill" label="Tiếp tục xác thực 2 bước" loading={loading} disabled={!canSubmit} onPress={handleSubmit} />

          <View style={styles.note}>
            <View style={styles.noteIcon}>
              <AntIcon name="SafetyCertificateOutlined" size={16} color={Colors.primary} />
            </View>
            <ThemedText themeColor="inkSecondary" style={styles.noteText}>
              Tài khoản quản trị bắt buộc xác thực 2 bước. Mọi thao tác đều được ghi nhật ký.
            </ThemedText>
          </View>
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    overflow: 'hidden',
    backgroundColor: Colors.accent,
  },
  bigCircle: {
    position: 'absolute',
    left: -120,
    top: 250,
    width: 520,
    height: 520,
    borderRadius: 260,
    backgroundColor: Colors.primary,
  },
  softCircle: {
    position: 'absolute',
    right: -70,
    top: -60,
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  ring: {
    position: 'absolute',
    left: -50,
    top: 120,
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 14,
    borderColor: 'rgba(255,255,255,0.16)',
  },
  recordArt: {
    position: 'absolute',
    right: 30,
    top: 70,
  },
  microscopeArt: {
    position: 'absolute',
    left: 26,
    top: 200,
  },
  top: {
    flex: 1,
    minHeight: 0,
  },
  head: {
    paddingHorizontal: 28,
    gap: 4,
  },
  brand: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 600,
    letterSpacing: 1.5,
    opacity: 0.9,
  },
  hello: {
    maxWidth: 220,
    fontFamily: FontFamily.heading,
    fontSize: 30,
    lineHeight: 38,
    fontWeight: 700,
  },
  figureArea: {
    flex: 1,
    minHeight: 0,
  },
  figure: {
    position: 'absolute',
    right: 16,
    bottom: -24,
    shadowColor: Colors.illustrationShadow,
    shadowOffset: { width: 0, height: 18 },
    shadowOpacity: 0.45,
    shadowRadius: 12,
  },
  sheet: {
    zIndex: 2,
    elevation: 8,
    flexShrink: 1,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    backgroundColor: Colors.background,
    shadowColor: 'rgba(30,30,90,1)',
    shadowOffset: { width: 0, height: -12 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
  },
  sheetContent: {
    gap: 14,
    paddingTop: 26,
    paddingHorizontal: 24,
  },
  titles: {
    gap: 2,
  },
  sheetTitle: {
    fontFamily: FontFamily.heading,
    fontSize: 24,
    lineHeight: 32,
    fontWeight: 700,
  },
  sheetSub: {
    fontSize: 14,
    lineHeight: 22,
  },
  forgotRow: {
    minHeight: 32,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  forgot: {
    fontSize: 14,
    lineHeight: 22,
    fontWeight: 600,
  },
  note: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: Colors.primarySoft,
  },
  noteIcon: {
    paddingTop: 2,
  },
  noteText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 20,
  },
});
