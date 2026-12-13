import { useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { sendResetCode } from '@/doctor/api/auth';
import { isValidPhone } from '@/patient/api/auth';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AuthHeader } from '@/shared/components/auth/auth-header';
import { AuthInput } from '@/shared/components/auth/auth-input';
import { AuthNoticeCard } from '@/shared/components/auth/auth-notice-card';
import { ForgotPasswordIllustration } from '@/shared/components/auth/illustrations/forgot-password';
import { PurpleHeroCard } from '@/shared/components/auth/purple-hero-card';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { resetNotice, type ResetNotice } from '@/shared/auth/reset-error';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<ResetNotice | null>(null);

  async function handleSend() {
    setLoading(true);
    setNotice(null);
    try {
      await sendResetCode(phone);
      router.push('/verify-code');
    } catch (error) {
      setNotice(resetNotice(error, 'Không thể gửi mã xác thực'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthBackground>
      <View style={{ paddingTop: insets.top }}>
        <AuthHeader title="Quên mật khẩu" onBack={() => router.back()} />
      </View>
      <KeyboardAvoidingView behavior="padding" style={styles.flex}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.content, { paddingBottom: Math.max(insets.bottom, 16) + 8 }]}>
        <View style={styles.hero}>
          <PurpleHeroCard illustration={(size) => <ForgotPasswordIllustration size={size} />} />
        </View>

        {/* The spec (AUTH_FORGOT_PASSWORD) sends the code by SMS to the phone number of the account, so the channel picker
            of the design is replaced by the phone number field. */}
        <ThemedText style={styles.lead}>Nhập số điện thoại của tài khoản để nhận mã xác thực qua SMS.</ThemedText>

        <AuthInput
          accessibilityLabel="Số điện thoại"
          prefixIcon="PhoneOutlined"
          placeholder="Số điện thoại"
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          autoComplete="tel"
        />

        <ThemedText themeColor="inkTertiary" style={styles.hint}>
          Nếu tài khoản tồn tại, mã sẽ được gửi trong vòng 1 phút.
        </ThemedText>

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
            label="Gửi mã xác thực"
            loading={loading}
            disabled={!isValidPhone(phone)}
            onPress={handleSend}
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
  hint: {
    marginTop: 16,
    fontSize: 13,
    lineHeight: 20,
  },
  notice: {
    marginTop: 16,
  },
  submit: {
    marginTop: 'auto',
    paddingTop: 24,
  },
});
