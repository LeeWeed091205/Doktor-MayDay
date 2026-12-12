import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { AntIcon } from '@/shared/components/icons/ant-icon';
import type { AntIconName } from '@/shared/components/icons/ant-icon-paths';
import { Colors, FontFamily, Radius } from '@/shared/constants/theme';

export type AuthInputProps = Omit<TextInputProps, 'style' | 'secureTextEntry'> & {
  accessibilityLabel: string;
  prefixIcon?: AntIconName;
  /** Shows the eye icon at the end and lets the user reveal or hide the text. */
  secureToggle?: boolean;
  /** Controlled reveal state; leave undefined to let the field keep it itself. */
  revealed?: boolean;
  onRevealedChange?: (revealed: boolean) => void;
  status?: 'error';
};

/** Field of the doctor design: 56 high, radius 12, three states (default, focused, error). */
export function AuthInput({
  prefixIcon,
  secureToggle = false,
  revealed: revealedProp,
  onRevealedChange,
  status,
  onFocus,
  onBlur,
  ...rest
}: AuthInputProps) {
  const [focused, setFocused] = useState(false);
  const [ownRevealed, setOwnRevealed] = useState(false);
  const revealed = revealedProp ?? ownRevealed;

  function toggleRevealed() {
    setOwnRevealed(!revealed);
    onRevealedChange?.(!revealed);
  }

  const isError = status === 'error';
  const iconColor = isError ? Colors.error : focused ? Colors.primary : Colors.inkTertiary;

  return (
    <View
      style={[
        styles.box,
        isError ? styles.boxError : focused ? styles.boxFocused : styles.boxDefault,
      ]}>
      {prefixIcon ? <AntIcon name={prefixIcon} size={18} color={iconColor} /> : null}
      <TextInput
        placeholderTextColor={Colors.inkTertiary}
        selectionColor={Colors.primary}
        secureTextEntry={secureToggle && !revealed}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        style={styles.input}
        {...rest}
      />
      {secureToggle ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={revealed ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
          hitSlop={6}
          onPress={toggleRevealed}
          style={styles.toggle}>
          <AntIcon name={revealed ? 'EyeOutlined' : 'EyeInvisibleOutlined'} size={18} color={Colors.inkTertiary} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    height: 56,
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
  input: {
    flex: 1,
    height: '100%',
    padding: 0,
    fontSize: 16,
    fontFamily: FontFamily.body,
    color: Colors.text,
  },
  toggle: {
    width: 44,
    height: 44,
    marginRight: -12,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
