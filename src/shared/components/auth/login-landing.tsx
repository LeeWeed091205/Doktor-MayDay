import { Pressable, StyleSheet, View } from 'react-native';

import { AuthInput } from '@/shared/components/auth/auth-input';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { Checkbox } from '@/shared/components/ui/checkbox';
import { Colors, FontFamily } from '@/shared/constants/theme';

export type LoginFormProps = {
  email: string;
  password: string;
  remember: boolean;
  loading: boolean;
  canSubmit: boolean;
  /** Kept by the screen so the two layouts share it: switching layouts remounts the fields. */
  passwordRevealed?: boolean;
  onChangePasswordRevealed?: (revealed: boolean) => void;
  /** Focus the password field on mount, so the keyboard stays open across the layout switch. */
  focusPassword?: boolean;
  onChangeEmail: (value: string) => void;
  onChangePassword: (value: string) => void;
  onChangeRemember: (value: boolean) => void;
  onSubmit: () => void;
  onForgot: () => void;
  /** The role tabs: both roles are one screen, so the tab changes state instead of navigating. */
  onChangeRole: (role: 'doctor' | 'patient') => void;
};

/**
 * BS-01 of the doctor design, the part inside the white sheet: titles, fields, the remember row, the button and the note. The
 * coral screen, the figure and the role tabs belong to `LoginShell`.
 */
export function DoctorLoginBody({
  email,
  password,
  remember,
  loading,
  canSubmit,
  passwordRevealed,
  onChangePasswordRevealed,
  onChangeEmail,
  onChangePassword,
  onChangeRemember,
  onSubmit,
  onForgot,
}: Omit<LoginFormProps, 'onChangeRole'>) {
  return (
    <>
      <View style={styles.titles}>
        <ThemedText style={styles.sheetTitle}>Đăng nhập tài khoản bác sĩ</ThemedText>
        <ThemedText themeColor="inkSecondary" style={styles.sheetSub}>
          Bệnh viện Da liễu Trung ương
        </ThemedText>
      </View>

      <AuthInput
        accessibilityLabel="Email hoặc mã nhân viên"
        prefixIcon="MailOutlined"
        placeholder="Email hoặc mã nhân viên"
        value={email}
        onChangeText={onChangeEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        autoCorrect={false}
      />
      <AuthInput
        accessibilityLabel="Mật khẩu"
        prefixIcon="LockOutlined"
        secureToggle
        revealed={passwordRevealed}
        onRevealedChange={onChangePasswordRevealed}
        placeholder="Mật khẩu"
        value={password}
        onChangeText={onChangePassword}
        autoCapitalize="none"
        autoComplete="current-password"
      />

      <View style={styles.row}>
        <Checkbox label="Ghi nhớ đăng nhập" checked={remember} onChange={onChangeRemember} />
        <Pressable accessibilityRole="link" accessibilityLabel="Quên mật khẩu?" onPress={onForgot} style={styles.link}>
          <ThemedText themeColor="primary" style={styles.linkText}>
            Quên mật khẩu?
          </ThemedText>
        </Pressable>
      </View>

      <Button size="cta" shape="pill" elevated label="Đăng nhập" loading={loading} disabled={!canSubmit} onPress={onSubmit} />

      <View style={styles.note}>
        <View style={styles.noteIcon}>
          <AntIcon name="SafetyCertificateOutlined" size={16} color={Colors.primary} />
        </View>
        <ThemedText themeColor="inkSecondary" style={styles.noteText}>
          Tài khoản do quản trị viên bệnh viện cấp. Liên hệ phòng CNTT nếu bạn chưa có tài khoản.
        </ThemedText>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  titles: {
    gap: 2,
  },
  sheetTitle: {
    fontFamily: FontFamily.heading,
    fontSize: 24,
    lineHeight: 32,
    fontWeight: 700,
  },
  sheetSub: {
    fontSize: 14,
    lineHeight: 22,
  },
  row: {
    minHeight: 44,
    marginTop: -6,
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
  note: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: Colors.primarySoft,
  },
  noteIcon: {
    paddingTop: 2,
  },
  noteText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 20,
  },
});
