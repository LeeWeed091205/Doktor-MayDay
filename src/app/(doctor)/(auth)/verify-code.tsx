import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getResetChannels, sendResetCode, verifyResetCode, type ResetChannelId } from '@/doctor/api/auth';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AuthHeader } from '@/shared/components/auth/auth-header';
import { AuthNoticeCard } from '@/shared/components/auth/auth-notice-card';
import { CodeInput } from '@/shared/components/auth/code-input';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { useCountdown } from '@/shared/auth/use-countdown';
import { resetNotice, type ResetNotice } from '@/shared/auth/reset-error';
import { Colors } from '@/shared/constants/theme';

const RESEND_SECONDS = 45;
const CODE_LENGTH = 6;

export default function VerifyCodeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { channel } = useLocalSearchParams<{ channel?: string }>();
  const channelId: ResetChannelId = channel === 'email' ? 'email' : 'sms';
  const masked = getResetChannels().find((item) => item.id === channelId)?.masked ?? '';

  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [resending, setResending] = useState(false);
  const [notice, setNotice] = useState<ResetNotice | null>(null);
  const { remaining, restart } = useCountdown(RESEND_SECONDS);

  async function handleVerify() {
    setLoading(true);
    setFailed(false);
    try {
      await verifyResetCode(code);
      router.push('/new-password');
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }

  async function handleResend() {
    if (resending) return;
    setResending(true);
    setNotice(null);
    try {
      await sendResetCode(channelId);
      setCode('');
      setFailed(false);
      restart();
    } catch (error) {
      setNotice(resetNotice(error, 'Không thể gửi lại mã'));
    } finally {
      setResending(false);
    }
  }

  return (
    <AuthBackground>
      <View style={{ paddingTop: insets.top }}>
        <AuthHeader title="Nhập mã xác thực" onBack={() => router.back()} />
      </View>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.content, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <View style={styles.center}>
          <ThemedText style={styles.intro}>
            Mã {CODE_LENGTH} số đã được gửi tới{'\n'}
            <ThemedText style={styles.destination}>{masked}</ThemedText>
          </ThemedText>

          {/* Copy drafted by the agent: the design has no wrong-code state. Needs designer sign-off. */}
          {failed ? (
            <View style={styles.notice}>
              <AuthNoticeCard
                tone="error"
                icon="CloseCircleFilled"
                title="Mã xác thực chưa đúng"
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
            size="cta"
            shape="pill"
            elevated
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
