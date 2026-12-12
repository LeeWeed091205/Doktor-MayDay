import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

type SignCheckRowProps = {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
};

/** One red-flag sign of BN-01: a large row (at least 52 px high), turning red once ticked as BN-02 shows. */
export function SignCheckRow({ label, checked, onChange }: SignCheckRowProps) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked }}
      onPress={() => onChange(!checked)}
      style={[styles.row, checked && styles.rowChecked]}>
      <View style={[styles.box, checked && styles.boxChecked]}>
        {checked ? (
          <ThemedText themeColor="onPrimary" style={styles.tick}>
            ✓
          </ThemedText>
        ) : null}
      </View>
      <ThemedText themeColor={checked ? 'error' : 'text'} style={[styles.label, checked && styles.labelChecked]}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
  },
  rowChecked: {
    // The design draws the ticked row with a 2 px border; the padding drops by 1 px so the row keeps its size.
    paddingVertical: 11,
    paddingHorizontal: 13,
    borderWidth: 2,
    borderColor: Colors.error,
    backgroundColor: Colors.errorSoft,
  },
  box: {
    width: 22,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: Colors.tagDefaultBorder,
    backgroundColor: Colors.background,
  },
  boxChecked: {
    borderWidth: 0,
    backgroundColor: Colors.error,
  },
  tick: {
    fontSize: 14,
    lineHeight: 16,
    fontWeight: 700,
  },
  label: {
    flex: 1,
    minWidth: 0,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 400,
  },
  labelChecked: {
    fontWeight: 600,
  },
});
