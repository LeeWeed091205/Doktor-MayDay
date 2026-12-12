import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { verifyAdminTwoFactor } from '@/admin/api/auth';
import { AuthError } from '@/doctor/api/auth';
import { resetNotice, type ResetNotice } from '@/shared/auth/reset-error';
import { saveSession } from '@/shared/auth/session';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AuthHeader } from '@/shared/components/auth/auth-header';
import { AuthNoticeCard } from '@/shared/components/auth/auth-notice-card';
import { CodeInput } from '@/shared/components/auth/code-input';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';

const CODE_LENGTH = 6;

/**
 * Step 2 of the admin sign-in: enter the 6-digit 2FA code.
 * ASSUMPTION: AD-02 draws the "no permission" body under the title "Xác thực 2 bước" (same defect as BN-06 and BN-08), so
 * the code entry follows BS-03/BN-06 (`(patient)/otp.tsx`) and the texts are drafted by the agent. Needs designer sign-off.
 */
export default function AdminTwoFactorScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { username } = useLocalSearchParams<{ username?: string }>();

  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [notice, setNotice] = useState<ResetNotice | null>(null);

  if (!username) {
    return <Redirect href="/admin/login" />;
  }

  async function handleVerify() {
    setLoading(true);
    setFailed(false);
    setNotice(null);
    try {
      const session = await verifyAdminTwoFactor(username as string, code);
      // ASSUMPTION [Inference]: not persisted (`persist = false`), so the admin session lives in memory only: the design
      // has no "remember me" for the admin. Needs designer sign-off.
      await saveSession(session, false);
      // Clear the sign-in screens from the stack: Back on the first tab must not return to AD-01.
      if (router.canDismiss()) {
        router.dismissAll();
      }
      router.replace('/admin/overview');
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

  return (
    <AuthBackground>
      <View style={{ paddingTop: insets.top }}>
        <AuthHeader title="Xác thực 2 bước" onBack={() => router.back()} />
      </View>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.content, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <View style={styles.center}>
          <ThemedText style={styles.intro}>Nhập mã 6 số từ ứng dụng xác thực.</ThemedText>

          {failed ? (
            <View style={styles.notice}>
              <AuthNoticeCard
                tone="error"
                icon="CloseCircleFilled"
                title="Mã chưa đúng"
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
        </View>

        <View style={styles.submit}>
          <Button shape="pill" label="Xác nhận" loading={loading} disabled={code.length < CODE_LENGTH} onPress={handleVerify} />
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
  notice: {
    alignSelf: 'stretch',
  },
  submit: {
    marginTop: 'auto',
    paddingTop: 24,
  },
});
