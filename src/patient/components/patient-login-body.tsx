import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AuthError } from '@/doctor/api/auth';
import { isValidPhone, loginPatient } from '@/patient/api/auth';
import { resetNotice, type ResetNotice } from '@/shared/auth/reset-error';
import { saveSession } from '@/shared/auth/session';
import { AuthNoticeCard } from '@/shared/components/auth/auth-notice-card';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { BnInput } from '@/patient/components/bn-input';
import { formatPhone } from '@/shared/components/patients/validate';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { Colors, FontFamily } from '@/shared/constants/theme';

/**
 * BN-05, the part inside the white sheet of `LoginShell`: phone and password fields, sign-in button and the "Tạo hồ sơ" link.
 * The design signs in with an SMS OTP, but the backend (spec AUTH_LOGIN) only takes a phone number and a password, so the OTP
 * step is replaced by a password field in the same style. The wrong-login message never says whether the number is registered. The layout around it (coral head, figure, sheet) follows BS-01 at the
 * user's request, not the BN-05 frame of the design. Needs designer sign-off.
 */
export function PatientLoginBody() {
  const router = useRouter();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<ResetNotice | null>(null);

  async function handleSubmit() {
    setLoading(true);
    setNotice(null);
    try {
      const session = await loginPatient(phone, password);
      await saveSession(session, true);
      // Clear the sign-in screens from the stack: Back on the first tab must not return to BN-00 or the sign-in.
      if (router.canDismiss()) {
        router.dismissAll();
      }
      router.replace('/today');
    } catch (error) {
      // Copy drafted by the agent: the design has no failure state for BN-05. Needs designer sign-off.
      if (error instanceof AuthError && error.kind === 'wrong_role') {
        setNotice({ title: 'Đây là tài khoản bác sĩ', message: 'Bác sĩ đăng nhập ở tab Bác sĩ.' });
      } else if (error instanceof AuthError) {
        setNotice({ title: 'Số điện thoại hoặc mật khẩu chưa đúng', message: 'Kiểm tra lại rồi thử lần nữa.' });
      } else {
        setNotice(resetNotice(error, 'Không đăng nhập được'));
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <View style={styles.titles}>
        <ThemedText style={styles.title}>Đăng nhập</ThemedText>
        <ThemedText themeColor="inkSecondary" style={styles.sub}>
          Nhập số điện thoại đã đăng ký khám tại viện và mật khẩu.
        </ThemedText>
      </View>

      <BnInput
        label="Số điện thoại"
        prefixIcon="PhoneOutlined"
        placeholder="0912 345 421"
        value={phone}
        onChangeText={(text) => setPhone(formatPhone(text))}
        keyboardType="phone-pad"
        autoComplete="tel"
        maxLength={12}
      />

      <BnInput
        label="Mật khẩu"
        prefixIcon="LockOutlined"
        placeholder="Mật khẩu"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="current-password"
      />

      <View style={styles.hint}>
        <AntIcon name="LockOutlined" size={13} color={Colors.inkTertiary} />
        <ThemedText themeColor="inkTertiary" style={styles.hintText}>
          Không chia sẻ mật khẩu cho bất kỳ ai.
        </ThemedText>
        <Pressable
          accessibilityRole="link"
          accessibilityLabel="Quên mật khẩu"
          onPress={() => router.push('/forgot-password')}
          style={styles.link}>
          <ThemedText themeColor="primary" style={styles.linkText}>
            Quên mật khẩu?
          </ThemedText>
        </Pressable>
      </View>

      {notice ? <AuthNoticeCard tone="error" icon="CloseCircleFilled" title={notice.title} message={notice.message} /> : null}

      {/* Pushed to the foot of the sheet, so the sheet keeps the doctor form's height. */}
      <View style={styles.bottom}>
        <Button
          shape="pill"
          elevated
          label="Đăng nhập"
          loading={loading}
          disabled={!isValidPhone(phone) || password.length === 0}
          onPress={handleSubmit}
        />
        <View style={styles.firstTime}>
          <ThemedText themeColor="inkSecondary" style={styles.firstTimeText}>
            Lần đầu dùng app?{' '}
          </ThemedText>
          <Pressable
            accessibilityRole="link"
            accessibilityLabel="Tạo hồ sơ"
            onPress={() => router.push('/intake/identity')}
            style={styles.link}>
            <ThemedText themeColor="primary" style={styles.linkText}>
              Tạo hồ sơ
            </ThemedText>
          </Pressable>
        </View>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  titles: {
    gap: 2,
  },
  title: {
    fontFamily: FontFamily.heading,
    fontSize: 24,
    lineHeight: 32,
    fontWeight: 700,
  },
  sub: {
    fontSize: 14,
    lineHeight: 22,
  },
  hint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  hintText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: 400,
  },
  bottom: {
    marginTop: 'auto',
    gap: 12,
  },
  firstTime: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  firstTimeText: {
    fontSize: 14,
    lineHeight: 22,
    fontWeight: 400,
  },
  link: {
    minHeight: 44,
    justifyContent: 'center',
  },
  linkText: {
    fontSize: 14,
    lineHeight: 22,
    fontWeight: 600,
  },
});
