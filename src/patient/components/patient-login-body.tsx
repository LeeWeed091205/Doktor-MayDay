import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { NEUTRAL_OTP_MESSAGE, OtpLimitError, isValidPhone, requestOtp } from '@/patient/api/auth';
import { resetNotice, type ResetNotice } from '@/shared/auth/reset-error';
import { AuthNoticeCard } from '@/shared/components/auth/auth-notice-card';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { BnInput } from '@/patient/components/bn-input';
import { formatPhone, normalizePhone } from '@/shared/components/patients/validate';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { Colors, FontFamily } from '@/shared/constants/theme';

/**
 * BN-05, the part inside the white sheet of `LoginShell`: phone field, OTP button and the "Tạo hồ sơ" link. The answer is the same
 * for every valid number (never says if it is registered). The layout around it (coral head, figure, sheet) follows BS-01 at the
 * user's request, not the BN-05 frame of the design. Needs designer sign-off.
 */
export function PatientLoginBody() {
  const router = useRouter();
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [notice, setNotice] = useState<ResetNotice | null>(null);

  async function handleSubmit() {
    setLoading(true);
    setNotice(null);
    try {
      await requestOtp(phone);
      setSent(true);
      router.push({ pathname: '/otp', params: { phone: normalizePhone(phone) } });
    } catch (error) {
      setSent(false);
      // Copy drafted by the agent: the design has no failure state for BN-05. Needs designer sign-off.
      setNotice(
        error instanceof OtpLimitError
          ? { title: 'Bạn đã yêu cầu mã quá nhiều lần', message: 'Vui lòng thử lại sau ít phút.' }
          : resetNotice(error, 'Không thể gửi mã OTP'),
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <View style={styles.titles}>
        <ThemedText style={styles.title}>Đăng nhập</ThemedText>
        <ThemedText themeColor="inkSecondary" style={styles.sub}>
          Nhập số điện thoại bạn đã đăng ký khám tại viện.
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

      <View style={styles.hint}>
        <AntIcon name="LockOutlined" size={13} color={Colors.inkTertiary} />
        <ThemedText themeColor="inkTertiary" style={styles.hintText}>
          {sent ? NEUTRAL_OTP_MESSAGE : 'Mã OTP gửi qua SMS. Không chia sẻ mã cho bất kỳ ai.'}
        </ThemedText>
      </View>

      {notice ? <AuthNoticeCard tone="error" icon="CloseCircleFilled" title={notice.title} message={notice.message} /> : null}

      {/* Pushed to the foot of the sheet, so the sheet keeps the doctor form's height. */}
      <View style={styles.bottom}>
        <Button
          shape="pill"
          elevated
          label="Nhận mã OTP"
          loading={loading}
          disabled={!isValidPhone(phone)}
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
