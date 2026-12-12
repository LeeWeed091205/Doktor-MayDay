import { useState } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { AntIcon } from '@/shared/components/icons/ant-icon';
import type { AntIconName } from '@/shared/components/icons/ant-icon-paths';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors, FontFamily } from '@/shared/constants/theme';

export type FieldInputProps = Omit<TextInputProps, 'style'> & {
  accessibilityLabel: string;
  /** Unit text at the end of the field ("tuần", "ngày", "/ 10"). */
  suffix?: string;
  /** Icon at the end of the field (the drop-down arrow of "Nghề nghiệp"). */
  suffixIcon?: AntIconName;
  /** Fixed width; the field fills its row when left out. */
  width?: number;
  /** Draws the focused look even without focus (the design shows the edited field this way). */
  active?: boolean;
};

/** Field of the record forms (BS-32..): 48 high, radius 12, grey fill that turns primary-tinted with a primary border. */
export function FieldInput({ suffix, suffixIcon, width, active = false, onFocus, onBlur, ...rest }: FieldInputProps) {
  const [focused, setFocused] = useState(false);
  const highlighted = focused || active;

  return (
    <View style={[styles.box, highlighted ? styles.boxFocused : styles.boxDefault, width ? { width } : undefined]}>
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
      {suffix ? (
        <ThemedText themeColor="inkSecondary" numberOfLines={1} style={styles.suffix}>
          {suffix}
        </ThemedText>
      ) : null}
      {suffixIcon ? <AntIcon name={suffixIcon} size={14} color={Colors.inkTertiary} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    borderRadius: 12,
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
  input: {
    flex: 1,
    // The unit keeps its width; a narrow field shrinks the number box instead of wrapping "mmHg" onto two lines.
    minWidth: 0,
    height: '100%',
    padding: 0,
    fontSize: 16,
    fontFamily: FontFamily.body,
    color: Colors.text,
  },
  suffix: {
    flexShrink: 0,
    fontSize: 15,
    lineHeight: 22,
  },
});
