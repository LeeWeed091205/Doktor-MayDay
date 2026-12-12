import { useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AuthError, resetPassword } from '@/doctor/api/auth';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AuthHeader } from '@/shared/components/auth/auth-header';
import { AuthInput } from '@/shared/components/auth/auth-input';
import { AuthNoticeCard } from '@/shared/components/auth/auth-notice-card';
import { ResetPasswordIllustration } from '@/shared/components/auth/illustrations/reset-password';
import { PurpleHeroCard } from '@/shared/components/auth/purple-hero-card';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { checkPassword, isPasswordValid } from '@/shared/auth/password-rules';
import { resetNotice, type ResetNotice } from '@/shared/auth/reset-error';
import { Colors } from '@/shared/constants/theme';

export default function NewPasswordScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<ResetNotice | null>(null);

  const rules = checkPassword(password, confirm);

  async function handleSave() {
    setLoading(true);
    setNotice(null);
    try {
      await resetPassword(password);
      router.replace('/password-changed');
    } catch (error) {
      // With the backend a wrong or expired code is only found here (spec AUTH_RESET_PASSWORD, code 3021).
      setNotice(
        error instanceof AuthError && error.kind === 'invalid_code'
          ? { title: 'Mã xác thực sai hoặc đã hết hạn', message: 'Quay lại để nhập lại mã hoặc gửi mã mới.' }
          : resetNotice(error, 'Không thể lưu mật khẩu mới'),
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthBackground>
      <View style={{ paddingTop: insets.top }}>
        <AuthHeader title="Đặt mật khẩu mới" onBack={() => router.back()} />
      </View>
      {/* Expo docs (keyboard-handling): on Android the app is edge-to-edge, so the window does not resize for the keyboard; set `behavior` on both platforms. */}
      <KeyboardAvoidingView behavior="padding" style={styles.flex}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.content, { paddingBottom: Math.max(insets.bottom, 16) + 8 }]}>
        <View style={styles.hero}>
          <PurpleHeroCard illustration={(size) => <ResetPasswordIllustration size={size} />} />
        </View>

        <ThemedText style={styles.lead}>Tạo mật khẩu mới cho tài khoản của bạn</ThemedText>

        <View style={styles.fields}>
          <AuthInput
            accessibilityLabel="Mật khẩu mới"
            prefixIcon="LockOutlined"
            secureToggle
            placeholder="Mật khẩu mới"
            value={password}
            onChangeText={setPassword}
            autoCapitalize="none"
            autoComplete="new-password"
          />
          <AuthInput
            accessibilityLabel="Nhập lại mật khẩu mới"
            prefixIcon="LockOutlined"
            secureToggle
            placeholder="Nhập lại mật khẩu mới"
            value={confirm}
            onChangeText={setConfirm}
            autoCapitalize="none"
            autoComplete="new-password"
          />
        </View>

        <View style={styles.rules}>
          {rules.map((rule) => (
            // The icon shape and the spoken state carry the result, not the colour alone.
            <View
              key={rule.label}
              accessible
              accessibilityLabel={`${rule.label}: ${rule.passed ? 'đã đạt' : 'chưa đạt'}`}
              style={styles.rule}>
              <AntIcon
                name={rule.passed ? 'CheckCircleFilled' : 'CheckCircleOutlined'}
                size={16}
                color={rule.passed ? Colors.success : Colors.inkTertiary}
              />
              <ThemedText themeColor="inkSecondary" style={styles.ruleText}>
                {rule.label}
              </ThemedText>
            </View>
          ))}
        </View>

        {notice ? (
          <View style={styles.notice}>
            <AuthNoticeCard tone="error" icon="CloseCircleFilled" title={notice.title} message={notice.message} />
          </View>
        ) : null}

        <View style={styles.submit}>
          <Button
            size="cta"
            shape="pill"
            elevated
            label="Lưu mật khẩu mới"
            loading={loading}
            disabled={!isPasswordValid(password, confirm)}
            onPress={handleSave}
          />
        </View>
      </ScrollView>
      </KeyboardAvoidingView>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  notice: {
    marginTop: 16,
  },
  content: {
    flexGrow: 1,
    paddingTop: 16,
    paddingHorizontal: 24,
  },
  hero: {
    marginTop: 44,
  },
  lead: {
    marginTop: 24,
    marginBottom: 16,
    fontSize: 16,
    lineHeight: 24,
  },
  fields: {
    gap: 16,
  },
  rules: {
    marginTop: 16,
    gap: 8,
  },
  rule: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  ruleText: {
    fontSize: 14,
    lineHeight: 22,
  },
  submit: {
    marginTop: 'auto',
    paddingTop: 24,
  },
});
