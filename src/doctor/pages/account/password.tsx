import { useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ApiError } from '@/shared/api/client';
import { changePassword } from '@/doctor/api/profile';
import { resetNotice, type ResetNotice } from '@/shared/auth/reset-error';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AuthNoticeCard } from '@/shared/components/auth/auth-notice-card';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { checkChangePassword, isChangePasswordValid } from '@/doctor/components/profile/change-password-rules';
import { PasswordField } from '@/doctor/components/profile/password-field';
import { PasswordRulesCard } from '@/doctor/components/profile/password-rules-card';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { Colors } from '@/shared/constants/theme';

/** BS-61: change password. The three fields start empty; the rules and the red states follow what is typed. */
export default function ChangePasswordScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<ResetNotice | null>(null);
  const [currentWrong, setCurrentWrong] = useState(false);

  const rules = checkChangePassword(current, next, confirm);
  const mismatch = confirm.length > 0 && confirm !== next;

  async function handleSave() {
    setLoading(true);
    setNotice(null);
    setCurrentWrong(false);
    try {
      const mustSignIn = await changePassword(current, next);
      if (mustSignIn) {
        // The backend signed every session out; the screen says so and leads to sign-in.
        router.replace('/password-changed');
      } else {
        router.back();
      }
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setCurrentWrong(true);
        setNotice({ title: 'Mật khẩu hiện tại không đúng', message: 'Kiểm tra lại mật khẩu hiện tại rồi thử lại.' });
      } else {
        setNotice(resetNotice(error, 'Không đổi được mật khẩu'));
      }
    } finally {
      setLoading(false);
    }
  }

  function handleCurrentChange(value: string) {
    setCurrent(value);
    setCurrentWrong(false);
  }

  return (
    <AuthBackground>
      <View style={{ paddingTop: insets.top }}>
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Quay lại"
            onPress={() => router.back()}
            style={styles.back}>
            <AntIcon name="ArrowLeftOutlined" size={22} color={Colors.text} />
          </Pressable>
          <ThemedText accessibilityRole="header" style={styles.title}>
            Đổi mật khẩu
          </ThemedText>
        </View>
      </View>
      {/* Expo docs (keyboard-handling): on Android the app is edge-to-edge, so the window does not resize for the keyboard; set `behavior` on both platforms. */}
      <KeyboardAvoidingView behavior="padding" style={styles.flex}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
          <PasswordField
            label="Mật khẩu hiện tại"
            value={current}
            onChangeText={handleCurrentChange}
            invalid={currentWrong}
            autoComplete="current-password"
          />
          <PasswordField label="Mật khẩu mới" value={next} onChangeText={setNext} autoComplete="new-password" />
          <PasswordField
            label="Nhập lại mật khẩu mới"
            value={confirm}
            onChangeText={setConfirm}
            error={mismatch ? 'Mật khẩu nhập lại chưa khớp' : undefined}
            autoComplete="new-password"
          />
          <PasswordRulesCard rules={rules} />
          {notice ? (
            <AuthNoticeCard tone="error" icon="CloseCircleFilled" title={notice.title} message={notice.message} />
          ) : null}
        </ScrollView>

        {/* The bar has no fill and no border, so the page gradient shows through. */}
        <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 16) }]}>
          <Button
            label="Lưu mật khẩu"
            size="cta"
            shape="pill"
            loading={loading}
            disabled={!isChangePasswordValid(current, next, confirm)}
            onPress={handleSave}
          />
        </View>
      </KeyboardAvoidingView>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  header: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
  },
  back: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 20,
    lineHeight: 28,
    fontWeight: 600,
  },
  content: {
    gap: 16,
    paddingTop: 8,
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  bar: {
    paddingTop: 12,
    paddingHorizontal: 24,
  },
});
