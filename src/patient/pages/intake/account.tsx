import { useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  isPhoneTakenError,
  MAX_PASSWORD,
  MIN_PASSWORD,
  registerPatientAccount,
} from '@/patient/api/intake';
import { BnInput } from '@/patient/components/bn-input';
import { InUseSheet } from '@/patient/components/in-use-sheet';
import { IntakeHeader } from '@/patient/components/intake-header';
import { useAutosave, useIntakeDraft } from '@/patient/logic/intake-draft';
import { intakeProgress } from '@/patient/logic/intake-progress';
import { ApiError } from '@/shared/api/client';
import { resetNotice, type ResetNotice } from '@/shared/auth/reset-error';
import { saveSession } from '@/shared/auth/session';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AuthNoticeCard } from '@/shared/components/auth/auth-notice-card';
import { formatPhone } from '@/shared/components/patients/validate';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';

/**
 * G5: step 1/4, create the account. Shown after BN-11 only when an API URL is set and nobody is signed in. The phone number of
 * BN-11 is the login name, so the patient only chooses a password and confirms the HIS code, which AUTH_REGISTER_PATIENT
 * requires (filled in when it was given on BN-10). On success the patient is signed in and goes to the home tab: the clinical
 * steps have no API (task 6.4, BE-8). A number that already has an account opens the BN-12 popup.
 */
export default function AccountScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { draft, update, save, saveState } = useIntakeDraft();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [inUse, setInUse] = useState(false);
  const [notice, setNotice] = useState<ResetNotice | null>(null);
  const [fieldError, setFieldError] = useState<'password' | 'confirm' | null>(null);

  useAutosave(draft);

  async function handleCreate() {
    setNotice(null);
    setFieldError(null);
    // Checked here so an invalid form never reaches the backend.
    if (password.length < MIN_PASSWORD || password.length > MAX_PASSWORD) {
      setFieldError('password');
      setNotice({ title: 'Mật khẩu chưa hợp lệ', message: `Mật khẩu cần từ ${MIN_PASSWORD} đến ${MAX_PASSWORD} ký tự` });
      return;
    }
    if (password !== confirm) {
      setFieldError('confirm');
      setNotice({ title: 'Mật khẩu chưa khớp', message: 'Hai mật khẩu không giống nhau' });
      return;
    }
    setBusy(true);
    try {
      await save();
      const session = await registerPatientAccount(draft, password, confirm);
      // Saved before leaving, or the next screens would run as if nobody were signed in.
      await saveSession(session, true);
      // Clear the intake and sign-in screens from the stack: Back on the first tab must not return to them.
      if (router.canDismiss()) {
        router.dismissAll();
      }
      router.replace('/today');
    } catch (error) {
      if (isPhoneTakenError(error)) {
        setInUse(true);
      } else if (error instanceof ApiError) {
        setNotice({ title: 'Không tạo được tài khoản', message: error.message });
      } else {
        setNotice(resetNotice(error, 'Không tạo được tài khoản'));
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthBackground>
      <IntakeHeader {...intakeProgress('account', draft)} saved={saveState === 'saved'} />
      {/* On Android the window already shrinks above the keyboard (as the admin forms rely on), so `padding` there would count the keyboard twice and squeeze the fields. */}
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
          <ThemedText style={styles.lead}>
            Số điện thoại {formatPhone(draft.phone)} sẽ là tên đăng nhập của bạn. Hãy đặt mật khẩu để đăng nhập lại sau này.
          </ThemedText>

          <BnInput
            label="Mã bệnh nhân HIS"
            prefixIcon="IdcardOutlined"
            value={draft.hisCode}
            onChangeText={(text) => update({ hisCode: text })}
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={50}
          />
          <ThemedText themeColor="inkTertiary" style={styles.hint}>
            Bắt buộc. Mã in trên sổ khám hoặc phiếu thu của bạn.
          </ThemedText>
          <BnInput
            label="Mật khẩu"
            prefixIcon="LockOutlined"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoCapitalize="none"
            autoComplete="new-password"
            status={fieldError === 'password' ? 'error' : undefined}
          />
          <BnInput
            label="Nhập lại mật khẩu"
            prefixIcon="LockOutlined"
            value={confirm}
            onChangeText={setConfirm}
            secureTextEntry
            autoCapitalize="none"
            autoComplete="new-password"
            status={fieldError === 'confirm' ? 'error' : undefined}
          />

          {notice ? <AuthNoticeCard tone="error" icon="CloseCircleFilled" title={notice.title} message={notice.message} /> : null}
        </ScrollView>
        <View style={[styles.footer, { paddingBottom: 8 + Math.max(insets.bottom, 16) }]}>
          <Button
            shape="pill"
            label="Tạo tài khoản"
            loading={busy}
            disabled={draft.hisCode.trim().length === 0 || password.length === 0 || confirm.length === 0}
            onPress={handleCreate}
          />
        </View>
      </KeyboardAvoidingView>

      <InUseSheet
        visible={inUse}
        onSignIn={() => {
          setInUse(false);
          router.push('/phone-login');
        }}
        onOtherNumber={() => {
          setInUse(false);
          update({ phone: '' });
          router.back();
        }}
      />
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    gap: 14,
    paddingTop: 6,
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  lead: {
    fontSize: 14,
    lineHeight: 22,
    fontWeight: 400,
  },
  hint: {
    marginTop: -6,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: 400,
  },
  footer: {
    paddingTop: 12,
    paddingHorizontal: 24,
  },
});
