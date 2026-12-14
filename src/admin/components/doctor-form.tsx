import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { DoctorDraftErrors } from '@/admin/logic/validate-account';
import {
  DOCTOR_ROLE_OPTIONS,
  DOCTOR_SPECIALTY_OPTIONS,
  DOCTOR_UNIT_OPTIONS,
  type DoctorDraft,
} from '@/admin/api/users';
import { AdminSelectField } from '@/admin/components/select-field';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { TextField } from '@/shared/components/ui/text-field';
import { Colors } from '@/shared/constants/theme';

/** The soft purple note with an info icon that AD-22 and AD-23 end with. */
export function AdminInfoNote({ text }: { text: string }) {
  return (
    <View style={styles.note}>
      <View style={styles.noteIcon}>
        <AntIcon name="InfoCircleFilled" size={16} color={Colors.primary} />
      </View>
      <ThemedText style={styles.noteText}>{text}</ThemedText>
    </View>
  );
}

type DoctorFormFooterProps = {
  submitLabel: string;
  /** Default "Huỷ"; step 2 of AD-22 (admin-manage-03) passes "Quay lại". */
  cancelLabel?: string;
  loading: boolean;
  onCancel: () => void;
  onSubmit: () => void;
};

/** The bar under AD-22 and AD-28: "Huỷ" (132 px) and the main button, over a thin line. */
export function DoctorFormFooter({ submitLabel, cancelLabel = 'Huỷ', loading, onCancel, onSubmit }: DoctorFormFooterProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.footer, { paddingBottom: 8 + insets.bottom }]}>
      <View style={styles.cancel}>
        <Button label={cancelLabel} shape="pill" variant="secondary" disabled={loading} onPress={onCancel} />
      </View>
      <View style={styles.submit}>
        <Button label={submitLabel} shape="pill" loading={loading} onPress={onSubmit} />
      </View>
    </View>
  );
}

type DoctorFormProps = {
  mode: 'create' | 'edit';
  value: DoctorDraft;
  onChange: (next: DoctorDraft) => void;
  errors: DoctorDraftErrors;
  /**
   * With the backend: the branches and roles it has. "Chuyên khoa" and "Email" are hidden (the backend has neither) and the
   * unit is a branch. Without it the mock's fixed choices are used.
   */
  live?: { units: readonly string[]; roles: readonly string[] };
};

/**
 * The seven fields of AD-22 in the design's order. "Khoa / phòng" and "Chuyên khoa" share a row. The design's note "Bước 2 là
 * phân quyền chi tiết theo permission matrix (AD-28)." sits outside the phone frame, so it is not drawn.
 * ASSUMPTION: in `edit` mode the user name is read-only (a user name is what the doctor signs in with) and the note about the
 * temporary password is hidden, since an existing doctor already has a password.
 */
export function DoctorForm({ mode, value, onChange, errors, live }: DoctorFormProps) {
  const unitSelect = (
    <AdminSelectField<string>
      label={live ? 'Chi nhánh' : 'Khoa / phòng'}
      value={value.unit}
      options={live ? live.units : DOCTOR_UNIT_OPTIONS}
      onChange={(unit) => onChange({ ...value, unit })}
      error={errors.unit}
    />
  );

  return (
    <View style={styles.form}>
      <TextField
        label="Họ và tên"
        value={value.fullName}
        onChangeText={(fullName) => onChange({ ...value, fullName })}
        autoCapitalize="words"
        error={errors.fullName}
      />
      <TextField
        label="Tên đăng nhập"
        value={value.username}
        onChangeText={(username) => onChange({ ...value, username })}
        autoCapitalize="none"
        autoCorrect={false}
        editable={mode === 'create'}
        error={errors.username}
      />
      {live ? (
        unitSelect
      ) : (
        <>
          <View style={styles.pair}>
            <View style={styles.half}>{unitSelect}</View>
            <View style={styles.half}>
              <AdminSelectField<string>
                label="Chuyên khoa"
                value={value.specialty}
                options={DOCTOR_SPECIALTY_OPTIONS}
                onChange={(specialty) => onChange({ ...value, specialty })}
                error={errors.specialty}
              />
            </View>
          </View>
          <TextField
            label="Email công vụ"
            value={value.email}
            onChangeText={(email) => onChange({ ...value, email })}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            error={errors.email}
          />
        </>
      )}
      <TextField
        label="Số điện thoại"
        value={value.phone}
        onChangeText={(phone) => onChange({ ...value, phone })}
        keyboardType="phone-pad"
        error={errors.phone}
      />
      <AdminSelectField<string>
        label="Vai trò"
        value={value.role}
        options={live ? live.roles : DOCTOR_ROLE_OPTIONS}
        onChange={(role) => onChange({ ...value, role })}
        error={errors.role}
      />
      {mode === 'create' ? (
        <AdminInfoNote
          text={
            live
              ? 'Ứng dụng tạo một mật khẩu tạm và chỉ hiện một lần sau khi tạo. Gửi mật khẩu đó cho người dùng; họ nên đổi ở lần đăng nhập đầu.'
              : 'Mật khẩu tạm và hướng dẫn bật 2FA gửi qua email công vụ. Bác sĩ phải đổi mật khẩu ở lần đăng nhập đầu.'
          }
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  // Design: padding 12 24 8, transparent with no line (the design's colour mode; only its mono mode draws white and a line), gap 12; "Huỷ" is 132 wide.
  footer: {
    flexDirection: 'row',
    gap: 12,
    paddingTop: 12,
    paddingHorizontal: 24,
  },
  cancel: {
    width: 132,
  },
  submit: {
    flex: 1,
  },
  // Design: gap 14 between the fields.
  form: {
    gap: 14,
  },
  pair: {
    flexDirection: 'row',
    gap: 12,
  },
  half: {
    flex: 1,
    minWidth: 0,
  },
  // Design: padding 12 14, radius 14, soft purple fill, gap 10.
  note: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: Colors.primarySoft,
  },
  noteIcon: {
    paddingTop: 2,
  },
  noteText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 400,
  },
});
