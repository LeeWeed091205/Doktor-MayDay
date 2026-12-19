import { useState } from 'react';
import { StyleSheet, View, type TextInputProps } from 'react-native';

import { AntIcon } from '@/shared/components/icons/ant-icon';
import { PatientInput } from '@/doctor/components/patients/patient-input';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

type PasswordFieldProps = Omit<TextInputProps, 'style' | 'secureTextEntry'> & {
  label: string;
  /** Draws the field red and shows this message under it. */
  error?: string;
  /** Draws the field red without a message (the screen shows the reason in a notice card). */
  invalid?: boolean;
};

/**
 * Labelled password field of BS-61: lock icon at the start, show/hide button at the end. A thin wrapper over
 * `PatientInput` (52 high, radius 12, same three states as the design's `inFill`, `inFocus` and `inErr`).
 */
export function PasswordField({ label, error, invalid = false, ...rest }: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);

  return (
    <View style={styles.field}>
      <ThemedText style={styles.label}>{label}</ThemedText>
      <PatientInput
        accessibilityLabel={label}
        prefixIcon="LockOutlined"
        suffixIcon={visible ? 'EyeOutlined' : 'EyeInvisibleOutlined'}
        suffixLabel={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
        onSuffixPress={() => setVisible((value) => !value)}
        secureTextEntry={!visible}
        autoCapitalize="none"
        autoCorrect={false}
        status={error || invalid ? 'error' : undefined}
        {...rest}
      />
      {error ? (
        <View accessibilityLiveRegion="polite" style={styles.error}>
          <AntIcon name="CloseCircleFilled" size={14} color={Colors.error} />
          <ThemedText style={styles.errorText}>{error}</ThemedText>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    gap: 6,
  },
  label: {
    fontSize: 14,
    lineHeight: 22,
    fontWeight: 500,
  },
  error: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  errorText: {
    flex: 1,
    color: Colors.error,
    fontSize: 14,
    lineHeight: 22,
  },
});
