import { useState } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { AntIcon } from '@/shared/components/icons/ant-icon';
import type { AntIconName } from '@/shared/components/icons/ant-icon-paths';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors, FontFamily, Radius } from '@/shared/constants/theme';

export type BnInputProps = Omit<TextInputProps, 'style'> & {
  label: string;
  prefixIcon?: AntIconName;
  /** Fixed unit after the text ("cm", "kg"), as BN-11 draws it. */
  suffixText?: string;
  /** Icon after the text (the chevron of a select field). */
  suffixIcon?: AntIconName;
  status?: 'error';
};

/**
 * Labelled field of the patient design (BN-05 and the intake forms): the Ant default input, 48 high, radius 12, 15 px text,
 * the label 13/500 above it. `AuthInput` is 56 high and `PatientInput` 52, both for the doctor design, so this is its own component.
 */
export function BnInput({ label, prefixIcon, suffixText, suffixIcon, status, onFocus, onBlur, ...rest }: BnInputProps) {
  const [focused, setFocused] = useState(false);
  const borderColor = status === 'error' ? Colors.error : focused ? Colors.primary : Colors.tagDefaultBorder;

  return (
    <View style={styles.container}>
      <ThemedText themeColor="inkSecondary" style={styles.label}>
        {label}
      </ThemedText>
      <View style={[styles.box, { borderColor }]}>
        {prefixIcon ? <AntIcon name={prefixIcon} size={18} color={Colors.primary} /> : null}
        <TextInput
          accessibilityLabel={label}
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
        {suffixText ? (
          <ThemedText themeColor="inkTertiary" style={styles.suffixText}>
            {suffixText}
          </ThemedText>
        ) : null}
        {suffixIcon ? <AntIcon name={suffixIcon} size={14} color={Colors.inkTertiary} /> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 6,
  },
  label: {
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 500,
  },
  box: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    borderRadius: Radius.control,
    borderWidth: 1,
    backgroundColor: Colors.background,
  },
  suffixText: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 400,
  },
  input: {
    flex: 1,
    paddingVertical: 0,
    fontFamily: FontFamily.body,
    fontSize: 15,
    color: Colors.text,
  },
});
