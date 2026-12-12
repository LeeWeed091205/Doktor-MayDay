import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { AntIcon } from '@/shared/components/icons/ant-icon';
import type { AntIconName } from '@/shared/components/icons/ant-icon-paths';
import { Colors, FontFamily, Radius } from '@/shared/constants/theme';

export type PatientInputProps = Omit<TextInputProps, 'style'> & {
  accessibilityLabel: string;
  prefixIcon?: AntIconName;
  suffixIcon?: AntIconName;
  /** Makes the end icon a button (e.g. clear the search); `suffixLabel` is what a screen reader says. */
  onSuffixPress?: () => void;
  suffixLabel?: string;
  /** Draws the focused look even without focus (BS-20 keeps it while the field has text). */
  active?: boolean;
  status?: 'error';
};

/**
 * Field of the patient forms (BS-22): 52 high, radius 12, three states (default, focused, error). `AuthInput` is 56
 * high and has no end icon, and it is shared with the sign-in screens, so this is a separate component.
 */
export function PatientInput({
  prefixIcon,
  suffixIcon,
  onSuffixPress,
  suffixLabel,
  active = false,
  status,
  onFocus,
  onBlur,
  ...rest
}: PatientInputProps) {
  const [focused, setFocused] = useState(false);
  const isError = status === 'error';
  const highlighted = focused || active;
  const iconColor = isError ? Colors.error : highlighted ? Colors.primary : Colors.inkTertiary;

  return (
    <View style={[styles.box, isError ? styles.boxError : highlighted ? styles.boxFocused : styles.boxDefault]}>
      {prefixIcon ? <AntIcon name={prefixIcon} size={18} color={iconColor} /> : null}
      <TextInput
        placeholderTextColor={Colors.inkTertiary}
        selectionColor={Colors.primary}
        onFocus={(event) => {
          setFocused(true);
          onFocus?.(event);
        }}
        onBlur={(event) => {
          setFocused(false);
          onBlur?.(event);
        }}
        style={styles.input}
        {...rest}
      />
      {suffixIcon && onSuffixPress ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={suffixLabel}
          hitSlop={8}
          onPress={onSuffixPress}
          style={styles.suffixButton}>
          <AntIcon name={suffixIcon} size={18} color={Colors.inkTertiary} />
        </Pressable>
      ) : suffixIcon ? (
        <AntIcon name={suffixIcon} size={18} color={iconColor} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    borderRadius: Radius.control,
    borderWidth: 1,
  },
  boxDefault: {
    backgroundColor: Colors.fillQuaternary,
    borderColor: 'transparent',
  },
  boxFocused: {
    backgroundColor: Colors.primarySoft,
    borderColor: Colors.primary,
  },
  boxError: {
    backgroundColor: Colors.errorFieldSoft,
    borderColor: Colors.error,
  },
  suffixButton: {
    width: 44,
    height: 44,
    marginRight: -14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    flex: 1,
    height: '100%',
    padding: 0,
    fontSize: 16,
    fontFamily: FontFamily.body,
    color: Colors.text,
  },
});
