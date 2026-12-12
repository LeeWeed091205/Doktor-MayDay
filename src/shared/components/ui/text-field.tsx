import { useState } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { ThemedText } from '@/shared/components/themed-text';
import { Colors, FontFamily, Radius, Spacing } from '@/shared/constants/theme';

export type TextFieldProps = Omit<TextInputProps, 'style'> & {
  label: string;
  /** Helper text, 13 px, right under the field. */
  hint?: string;
  /** Field-level error: red border plus a 13 px message under the field. Never use a banner for this. */
  error?: string;
};

export function TextField({ label, hint, error, onFocus, onBlur, ...rest }: TextFieldProps) {
  const [focused, setFocused] = useState(false);

  const borderColor = error ? Colors.error : focused ? Colors.primary : Colors.primaryBorder;

  return (
    <View style={styles.container}>
      <ThemedText type="small" style={styles.label}>
        {label}
      </ThemedText>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={Colors.textSecondary}
        {...rest}
        onFocus={(event) => {
          setFocused(true);
          onFocus?.(event);
        }}
        onBlur={(event) => {
          setFocused(false);
          onBlur?.(event);
        }}
        style={[styles.input, { borderColor }]}
      />
      {error ? (
        <ThemedText
          accessibilityLiveRegion="polite"
          themeColor="error"
          type="small"
          style={styles.message}>
          {error}
        </ThemedText>
      ) : hint ? (
        <ThemedText themeColor="textSecondary" type="small" style={styles.message}>
          {hint}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.one,
  },
  label: {
    fontWeight: 600,
  },
  input: {
    // Style guide: inputs are 48 px high. Text is at least 16 px so Android does not zoom or clip it.
    minHeight: 48,
    paddingHorizontal: Spacing.three,
    borderWidth: 1,
    borderRadius: Radius.control,
    backgroundColor: Colors.background,
    color: Colors.text,
    fontFamily: FontFamily.body,
    fontSize: 16,
    fontWeight: 400,
  },
  message: {
    fontSize: 13,
    lineHeight: 18,
  },
});
