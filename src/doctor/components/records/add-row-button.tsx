import { Pressable, StyleSheet } from 'react-native';

import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

type AddRowButtonProps = {
  label: string;
  onPress: () => void;
};

/** Dashed full-width button that adds a row ("+ Thêm test CIndU", "+ Thêm thuốc đã dùng", "+ Thêm dòng"). */
export function AddRowButton({ label, onPress }: AddRowButtonProps) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={styles.button}>
      <ThemedText themeColor="primary" style={styles.label}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: Colors.primary,
  },
  label: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
});
