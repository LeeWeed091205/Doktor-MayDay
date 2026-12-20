import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AuthError } from '@/doctor/api/auth';
import { NEUTRAL_OTP_MESSAGE, OtpLimitError, requestOtp, verifyOtp } from '@/patient/api/auth';
import { resetNotice, type ResetNotice } from '@/shared/auth/reset-error';
import { saveSession } from '@/shared/auth/session';
import { useCountdown } from '@/shared/auth/use-countdown';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AuthHeader } from '@/shared/components/auth/auth-header';
import { AuthNoticeCard } from '@/shared/components/auth/auth-notice-card';
import { CodeInput } from '@/shared/components/auth/code-input';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { Colors } from '@/shared/constants/theme';
import { mockOnlyScreen } from '@/patient/logic/mock-only';

const RESEND_SECONDS = 45;
const CODE_LENGTH = 6;

/** "0912345421" becomes "0912 ••• 421": the number the code goes to, without showing all of it. */
function maskPhone(digits: string): string {
  return digits.length >= 7 ? `${digits.slice(0, 4)} ••• ${digits.slice(-3)}` : digits;
}

/**
 * BN-06: enter the OTP. The design file has no OTP screen (its "BN-06" cell draws the 403 of BN-08), so the layout follows the
 * doctor's code screen (`(auth)/verify-code.tsx`) under the header "Nhập mã OTP" and the texts are drafted by the agent.
 * Needs designer sign-off.
 */
function OtpScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { phone } = useLocalSearchParams<{ phone?: string }>();

  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [resending, setResending] = useState(false);
  const [notice, setNotice] = useState<ResetNotice | null>(null);
  const { remaining, restart } = useCountdown(RESEND_SECONDS);

  if (!phone) {
    return <Redirect href="/phone-login" />;
  }

  async function handleVerify() {
    setLoading(true);
    setFailed(false);
    setNotice(null);
    try {
      const session = await verifyOtp(phone as string, code);
      await saveSession(session, true);
      // Clear the sign-in screens from the stack: Back on the first tab must not return to BN-00 or the sign-in.
      if (router.canDismiss()) {
        router.dismissAll();
      }
      router.replace('/today');
    } catch (error) {
      if (error instanceof AuthError) {
        setFailed(true);
      } else {
        setNotice(resetNotice(error, 'Không thể xác nhận mã'));
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleResend() {
    if (resending) return;
    setResending(true);
    setNotice(null);
    try {
      await requestOtp(phone as string);
      setCode('');
      setFailed(false);
      restart();
    } catch (error) {
      setNotice(
        error instanceof OtpLimitError
          ? { title: 'Bạn đã yêu cầu mã quá nhiều lần', message: 'Vui lòng thử lại sau ít phút.' }
          : resetNotice(error, 'Không thể gửi lại mã'),
      );
    } finally {
      setResending(false);
    }
  }

  return (
    <AuthBackground>
      <View style={{ paddingTop: insets.top }}>
        <AuthHeader title="Nhập mã OTP" onBack={() => router.back()} />
      </View>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.content, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <View style={styles.center}>
          <ThemedText style={styles.intro}>
            {NEUTRAL_OTP_MESSAGE} tới{'\n'}
            <ThemedText style={styles.destination}>{maskPhone(phone)}</ThemedText>
          </ThemedText>

          {failed ? (
            <View style={styles.notice}>
              <AuthNoticeCard
                tone="error"
                icon="CloseCircleFilled"
                title="Mã OTP chưa đúng"
                message="Kiểm tra lại mã và thử nhập lại."
              />
            </View>
          ) : null}
          {notice ? (
            <View style={styles.notice}>
              <AuthNoticeCard tone="error" icon="CloseCircleFilled" title={notice.title} message={notice.message} />
            </View>
          ) : null}

          <CodeInput
            value={code}
            onChange={(next) => {
              setCode(next);
              // A new attempt: the "wrong code" card is about the previous one.
              setFailed(false);
            }}
          />

          <View style={styles.meta}>
            {remaining > 0 ? (
              <ThemedText style={styles.resendLine}>
                Gửi lại mã sau{' '}
                <ThemedText themeColor="primary" style={styles.resendCount}>
                  {remaining} s
                </ThemedText>
              </ThemedText>
            ) : (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Gửi lại mã"
                onPress={handleResend}
                style={styles.resend}>
                <ThemedText themeColor="primary" style={[styles.resendLine, styles.resendCount]}>
                  Gửi lại mã
                </ThemedText>
              </Pressable>
            )}
            <View style={styles.validity}>
              <AntIcon name="ClockCircleOutlined" size={13} color={Colors.inkTertiary} />
              <ThemedText themeColor="inkTertiary" style={styles.validityText}>
                Mã có hiệu lực trong 5 phút
              </ThemedText>
            </View>
          </View>
        </View>

        <View style={styles.submit}>
          <Button
            shape="pill"
            label="Xác nhận mã"
            loading={loading}
            disabled={code.length < CODE_LENGTH}
            onPress={handleVerify}
          />
        </View>
      </ScrollView>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    paddingHorizontal: 24,
  },
  center: {
    alignItems: 'center',
    paddingTop: 48,
    gap: 32,
  },
  intro: {
    fontSize: 16,
    lineHeight: 24,
    textAlign: 'center',
  },
  destination: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: 600,
  },
  notice: {
    alignSelf: 'stretch',
  },
  meta: {
    alignItems: 'center',
    gap: 6,
  },
  resend: {
    minHeight: 44,
    justifyContent: 'center',
  },
  resendLine: {
    fontSize: 16,
    lineHeight: 24,
  },
  resendCount: {
    fontWeight: 600,
  },
  validity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  validityText: {
    fontSize: 13,
    lineHeight: 20,
  },
  submit: {
    marginTop: 'auto',
    paddingTop: 24,
  },
});

export default mockOnlyScreen(OtpScreen, 'Nhập mã OTP');
