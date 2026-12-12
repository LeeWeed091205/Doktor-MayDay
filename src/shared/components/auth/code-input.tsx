import { Platform, StyleSheet, TextInput, View } from 'react-native';

import { ThemedText } from '@/shared/components/themed-text';
import { Colors, FontFamily } from '@/shared/constants/theme';

const CODE_LENGTH = 6;

export type CodeInputProps = {
  value: string;
  onChange: (value: string) => void;
};

/** Six 48x58 boxes showing the digits typed into one transparent input laid over them. */
export function CodeInput({ value, onChange }: CodeInputProps) {
  // The design highlights the box of the last typed digit (the first box while empty). [Inference] from BS-03.
  const highlighted = Math.max(value.length - 1, 0);

  return (
    <View style={styles.container}>
      <View style={styles.boxes}>
        {Array.from({ length: CODE_LENGTH }, (_, index) => (
          <View key={index} style={[styles.box, index === highlighted ? styles.boxActive : styles.boxIdle]}>
            <ThemedText style={styles.digit}>{value[index] ?? ''}</ThemedText>
          </View>
        ))}
      </View>
      <TextInput
        accessibilityLabel="Mã xác thực 6 số"
        value={value}
        onChangeText={(text) => onChange(text.replace(/\D/g, '').slice(0, CODE_LENGTH))}
        keyboardType="number-pad"
        // No maxLength: it would cut a pasted "123 456" before onChangeText strips the space. The slice above caps it.
        autoFocus
        autoComplete={Platform.OS === 'android' ? 'sms-otp' : 'one-time-code'}
        textContentType="oneTimeCode"
        caretHidden
        style={styles.input}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    maxWidth: '100%',
  },
  boxes: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
  },
  box: {
    width: 48,
    height: 58,
    flexShrink: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
  },
  boxIdle: {
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.fillQuaternary,
  },
  boxActive: {
    borderWidth: 2,
    borderColor: Colors.primary,
    backgroundColor: Colors.primarySoft,
  },
  digit: {
    fontFamily: FontFamily.body,
    fontSize: 24,
    fontWeight: 600,
  },
  input: {
    ...StyleSheet.absoluteFill,
    opacity: 0,
  },
});
