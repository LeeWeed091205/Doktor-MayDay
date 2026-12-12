import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getResetChannels, sendResetCode, type ResetChannelId } from '@/doctor/api/auth';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AuthHeader } from '@/shared/components/auth/auth-header';
import { AuthNoticeCard } from '@/shared/components/auth/auth-notice-card';
import { ForgotPasswordIllustration } from '@/shared/components/auth/illustrations/forgot-password';
import { PurpleHeroCard } from '@/shared/components/auth/purple-hero-card';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { resetNotice, type ResetNotice } from '@/shared/auth/reset-error';
import { Colors } from '@/shared/constants/theme';

const CHANNEL_ICON = { sms: 'MessageFilled', email: 'MailFilled' } as const;

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const channels = getResetChannels();
  const [channelId, setChannelId] = useState<ResetChannelId>('sms');
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<ResetNotice | null>(null);

  async function handleSend() {
    setLoading(true);
    setNotice(null);
    try {
      await sendResetCode(channelId);
      router.push({ pathname: '/verify-code', params: { channel: channelId } });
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
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: Math.max(insets.bottom, 16) + 8 }]}>
        <View style={styles.hero}>
          <PurpleHeroCard illustration={(size) => <ForgotPasswordIllustration size={size} />} />
        </View>

        <ThemedText style={styles.lead}>Chọn nơi nhận mã xác thực để đặt lại mật khẩu.</ThemedText>

        <View style={styles.options} accessibilityRole="radiogroup">
          {channels.map((channel) => {
            const selected = channel.id === channelId;
            return (
              <Pressable
                key={channel.id}
                accessibilityRole="radio"
                accessibilityLabel={`${channel.label}, ${channel.masked}`}
                accessibilityState={{ selected }}
                onPress={() => setChannelId(channel.id)}
                style={[styles.option, selected ? styles.optionSelected : styles.optionIdle]}>
                <View style={styles.iconCircle}>
                  <AntIcon name={CHANNEL_ICON[channel.id]} size={24} color={Colors.primary} />
                </View>
                <View style={styles.optionText}>
                  <ThemedText themeColor="inkTertiary" style={styles.optionLabel}>
                    {channel.label}
                  </ThemedText>
                  <ThemedText style={styles.optionValue}>{channel.masked}</ThemedText>
                </View>
                {selected ? <AntIcon name="CheckCircleFilled" size={22} color={Colors.primary} /> : null}
              </Pressable>
            );
          })}
        </View>

        <ThemedText themeColor="inkTertiary" style={styles.hint}>
          Nếu tài khoản tồn tại, mã sẽ được gửi trong vòng 1 phút.
        </ThemedText>

        {notice ? (
          <View style={styles.notice}>
            <AuthNoticeCard tone="error" icon="CloseCircleFilled" title={notice.title} message={notice.message} />
          </View>
        ) : null}

        <View style={styles.submit}>
          <Button size="cta" shape="pill" elevated label="Gửi mã xác thực" loading={loading} onPress={handleSend} />
        </View>
      </ScrollView>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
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
  options: {
    gap: 16,
  },
  option: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    padding: 20,
    borderRadius: 16,
    backgroundColor: Colors.background,
  },
  optionSelected: {
    borderWidth: 2,
    borderColor: Colors.primary,
  },
  optionIdle: {
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionText: {
    flex: 1,
    gap: 2,
  },
  optionLabel: {
    fontSize: 14,
    lineHeight: 22,
  },
  optionValue: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: 600,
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
