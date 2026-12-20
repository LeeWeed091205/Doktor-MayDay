import { useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ApiError } from '@/shared/api/client';
import { ResponseCode } from '@/shared/api/response-codes';
import { resetNotice, type ResetNotice } from '@/shared/auth/reset-error';
import { checkChangePassword, isChangePasswordValid } from '@/shared/components/account/change-password-rules';
import { PasswordField } from '@/shared/components/account/password-field';
import { PasswordRulesCard } from '@/shared/components/account/password-rules-card';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AuthNoticeCard } from '@/shared/components/auth/auth-notice-card';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { Colors } from '@/shared/constants/theme';

type ChangePasswordScreenProps = {
  /**
   * Sends the change. Resolves `true` when the backend signed every session out (the caller has cleared the session), so the
   * screen leaves for `signedOutHref`; `false` when the user stays signed in (mock), so it goes back. A wrong current password
   * must reject with an `ApiError` of status 401.
   */
  submit: (current: string, next: string) => Promise<boolean>;
  /** Where to go after the backend signed the user out: the "password changed" screen that leads to the role's sign-in. */
  signedOutHref: Href;
};

/**
 * BS-61 "Đổi mật khẩu", shared by the roles since task 6.12: the doctor (BS-61), the admin, and the patient (task 6.2) each
 * wrap it with their own `submit`. The three fields start empty; the rules and the red states follow what is typed.
 */
export function ChangePasswordScreen({ submit, signedOutHref }: ChangePasswordScreenProps) {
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
      const mustSignIn = await submit(current, next);
      if (mustSignIn) {
        // The backend signed every session out; the next screen says so and leads to sign-in.
        router.replace(signedOutHref);
      } else {
        router.back();
      }
    } catch (error) {
      // A 401 with code 1002 is an expired session, not a wrong password.
      if (error instanceof ApiError && error.status === 401 && error.code !== ResponseCode.AUTHENTICATION_REQUIRED) {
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
      {/* Android already resizes the window for the keyboard: padding there too pushed the content up twice and squeezed the form (task 6.2). */}
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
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
