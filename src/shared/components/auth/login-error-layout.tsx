import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Ellipse } from 'react-native-svg';

import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AuthInput } from '@/shared/components/auth/auth-input';
import { AuthNoticeCard } from '@/shared/components/auth/auth-notice-card';
import { DoctorFemaleIllustration } from '@/shared/components/auth/illustrations/doctor-female';
import { MedicalCrossIllustration } from '@/shared/components/auth/illustrations/medical-cross';
import type { LoginFormProps } from '@/shared/components/auth/login-landing';
import { RoleTabs } from '@/shared/components/auth/role-tabs';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { Checkbox } from '@/shared/components/ui/checkbox';
import { Colors, FontFamily } from '@/shared/constants/theme';

export type LoginFailure =
  | { kind: 'invalid_credentials'; attemptsLeft?: number }
  | { kind: 'locked' }
  | { kind: 'wrong_role' }
  | { kind: 'offline' }
  | { kind: 'unknown' };

type LoginErrorLayoutProps = LoginFormProps & { failure: LoginFailure };

// Copy for locked / unknown / offline is drafted by the agent: the design only shows the wrong-credentials card
// and a designer note for offline. Needs designer sign-off.
function noticeFor(failure: LoginFailure): { title: string; message?: string } | null {
  switch (failure.kind) {
    case 'invalid_credentials':
      return {
        title: 'Tên đăng nhập hoặc mật khẩu chưa đúng',
        // The backend has no attempt counter, so the count is shown only when the mock gives one.
        message:
          failure.attemptsLeft === undefined
            ? 'Kiểm tra lại rồi thử lần nữa.'
            : `Bạn còn ${failure.attemptsLeft} lần thử trước khi tài khoản bị khoá tạm thời 15 phút.`,
      };
    case 'wrong_role':
      return {
        title: 'Tài khoản này không phải tài khoản bác sĩ',
        message: 'Bệnh nhân đăng nhập ở tab Bệnh nhân.',
      };
    case 'locked':
      return {
        title: 'Tài khoản tạm khoá 15 phút',
        message: 'Bạn đã nhập sai quá số lần cho phép. Thử lại sau 15 phút hoặc đặt lại mật khẩu.',
      };
    case 'unknown':
      return { title: 'Không đăng nhập được. Vui lòng thử lại.' };
    case 'offline':
      return null;
  }
}

/** BS-01b of the doctor design: gradient screen, coral hero card, error card, red password field. */
export function LoginErrorLayout({
  failure,
  email,
  password,
  remember,
  loading,
  canSubmit,
  passwordRevealed,
  onChangePasswordRevealed,
  focusPassword,
  onChangeEmail,
  onChangePassword,
  onChangeRemember,
  onSubmit,
  onForgot,
  onChangeRole,
}: LoginErrorLayoutProps) {
  const insets = useSafeAreaInsets();
  const notice = noticeFor(failure);
  const passwordWrong = failure.kind === 'invalid_credentials';

  return (
    <AuthBackground>
      {/* Expo docs (keyboard-handling): Android is edge-to-edge, so set `behavior` or the fields and button stay under the keyboard. */}
      <KeyboardAvoidingView behavior="padding" style={styles.flex}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + 8, paddingBottom: Math.max(insets.bottom, 16) + 24 },
        ]}>
        <View style={styles.top}>
          <View style={styles.hero}>
            <Svg width={220} height={160} style={styles.heroEllipse}>
              <Ellipse cx={110} cy={80} rx={110} ry={80} fill={Colors.primary} opacity={0.9} />
            </Svg>
            <View style={styles.heroCross}>
              <MedicalCrossIllustration size={44} />
            </View>
            <DoctorFemaleIllustration size={180} />
          </View>
          <View style={styles.tabs}>
            <RoleTabs active="doctor" onChange={onChangeRole} />
          </View>
          <View style={styles.titles}>
            <ThemedText accessibilityRole="header" style={styles.title}>
              Đăng nhập tài khoản bác sĩ
            </ThemedText>
            <ThemedText themeColor="inkSecondary" style={styles.sub}>
              DR MAYDAY · Bệnh viện Da liễu Trung ương
            </ThemedText>
          </View>
        </View>

        {notice ? (
          <View style={styles.noticeWrap}>
            <AuthNoticeCard tone="error" icon="CloseCircleFilled" title={notice.title} message={notice.message} />
          </View>
        ) : null}

        <View style={[styles.fields, !notice && styles.fieldsNoNotice]}>
          <AuthInput
            accessibilityLabel="Email hoặc mã nhân viên"
            prefixIcon="MailOutlined"
            placeholder="Email hoặc mã nhân viên"
            value={email}
            onChangeText={onChangeEmail}
            keyboardType="default"
            autoCapitalize="none"
            autoComplete="username"
            autoCorrect={false}
          />
          <View style={styles.passwordBlock}>
            <AuthInput
              accessibilityLabel="Mật khẩu"
              prefixIcon="LockOutlined"
              secureToggle
              revealed={passwordRevealed}
              onRevealedChange={onChangePasswordRevealed}
              autoFocus={focusPassword}
              status={passwordWrong ? 'error' : undefined}
              placeholder="Mật khẩu"
              value={password}
              onChangeText={onChangePassword}
              autoCapitalize="none"
              autoComplete="current-password"
            />
            {passwordWrong ? (
              <View style={styles.errorLine}>
                <AntIcon name="CloseCircleFilled" size={14} color={Colors.error} />
                <ThemedText themeColor="error" style={styles.errorText}>
                  Mật khẩu chưa đúng
                </ThemedText>
              </View>
            ) : null}
          </View>
          <View style={styles.row}>
            <Checkbox label="Ghi nhớ đăng nhập" checked={remember} onChange={onChangeRemember} />
            <Pressable accessibilityRole="link" accessibilityLabel="Quên mật khẩu?" onPress={onForgot} style={styles.link}>
              <ThemedText themeColor="primary" style={styles.linkText}>
                Quên mật khẩu?
              </ThemedText>
            </Pressable>
          </View>
        </View>

        <View style={styles.submit}>
          <Button
            size="cta"
            shape="pill"
            elevated
            label="Đăng nhập lại"
            loading={loading}
            disabled={!canSubmit}
            onPress={onSubmit}
          />
        </View>

        {failure.kind === 'offline' ? (
          <View style={styles.offline}>
            <AuthNoticeCard tone="warning" icon="WifiOutlined" message="Không có kết nối. Kiểm tra mạng và thử lại." />
          </View>
        ) : null}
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
    paddingHorizontal: 24,
  },
  top: {
    alignItems: 'center',
    gap: 16,
  },
  hero: {
    width: '100%',
    height: 190,
    borderRadius: 28,
    overflow: 'hidden',
    backgroundColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  heroEllipse: {
    position: 'absolute',
    left: -40,
    bottom: -70,
  },
  heroCross: {
    position: 'absolute',
    left: 22,
    top: 22,
  },
  tabs: {
    alignSelf: 'stretch',
  },
  titles: {
    // Stretch (not center): the text then takes the card width instead of a width measured before the font applied, which clipped "sĩ".
    alignSelf: 'stretch',
    alignItems: 'stretch',
    gap: 4,
  },
  title: {
    fontFamily: FontFamily.heading,
    fontSize: 26,
    lineHeight: 34,
    fontWeight: 700,
    textAlign: 'center',
  },
  sub: {
    fontSize: 14,
    lineHeight: 22,
    textAlign: 'center',
  },
  noticeWrap: {
    marginTop: 32,
  },
  fields: {
    gap: 16,
    marginTop: 16,
  },
  fieldsNoNotice: {
    marginTop: 32,
  },
  passwordBlock: {
    gap: 6,
  },
  errorLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  errorText: {
    fontSize: 14,
    lineHeight: 22,
  },
  row: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
  submit: {
    marginTop: 24,
  },
  offline: {
    marginTop: 'auto',
    paddingTop: 24,
  },
});
