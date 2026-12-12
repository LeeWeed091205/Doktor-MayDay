import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AdminSheetFrame } from '@/admin/components/reason-sheet';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

type AdminSelectFieldProps<T extends string> = {
  label: string;
  value: T;
  options: readonly T[];
  onChange: (next: T) => void;
  /** A red 13 px message under the box. */
  error?: string;
};

/**
 * A pick-one field of AD-22 ("Khoa / phòng", "Chuyên khoa", "Vai trò"): a read-only box with the value and "▾". Pressing it opens
 * the options in a bottom sheet. ASSUMPTION: the design draws only the closed box, so the sheet and its title (the label) are the
 * agent's (Needs designer sign-off).
 */
export function AdminSelectField<T extends string>({ label, value, options, onChange, error }: AdminSelectFieldProps<T>) {
  const [open, setOpen] = useState(false);

  return (
    <View style={styles.container}>
      <ThemedText themeColor="textSecondary" style={styles.label}>
        {label}
      </ThemedText>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value}`}
        onPress={() => setOpen(true)}
        style={[styles.box, error ? styles.boxError : null]}>
        <ThemedText numberOfLines={1} style={styles.value}>
          {value}
        </ThemedText>
        <ThemedText themeColor="inkTertiary" style={styles.arrow}>
          ▾
        </ThemedText>
      </Pressable>
      {error ? (
        <ThemedText accessibilityLiveRegion="polite" themeColor="error" style={styles.error}>
          {error}
        </ThemedText>
      ) : null}

      <AdminSheetFrame visible={open} onRequestClose={() => setOpen(false)}>
        <ThemedText accessibilityRole="header" style={styles.sheetTitle}>
          {label}
        </ThemedText>
        <View>
          {options.map((option) => {
            const selected = option === value;
            return (
              <Pressable
                key={option}
                accessibilityRole="button"
                accessibilityLabel={option}
                accessibilityState={{ selected }}
                onPress={() => {
                  onChange(option);
                  setOpen(false);
                }}
                style={({ pressed }) => [styles.option, pressed && styles.optionPressed]}>
                <ThemedText style={[styles.optionLabel, selected && styles.optionSelected]}>{option}</ThemedText>
                {selected ? <AntIcon name="CheckOutlined" size={18} color={Colors.primary} /> : null}
              </Pressable>
            );
          })}
        </View>
      </AdminSheetFrame>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 6,
    minWidth: 0,
  },
  label: {
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 500,
  },
  // Design: min height 48, radius 12, 1 px border, padding 0 14, gap 8, 15 px value.
  box: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.tagDefaultBorder,
    backgroundColor: Colors.background,
  },
  boxError: {
    borderColor: Colors.error,
  },
  value: {
    flex: 1,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 400,
  },
  arrow: {
    fontSize: 14,
    lineHeight: 14,
    fontWeight: 400,
  },
  error: {
    fontSize: 13,
    lineHeight: 18,
  },
  sheetTitle: {
    fontSize: 20,
    lineHeight: 28,
    fontWeight: 600,
    textAlign: 'center',
  },
  option: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSecondary,
  },
  optionPressed: {
    backgroundColor: Colors.fillQuaternary,
  },
  optionLabel: {
    flex: 1,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 400,
  },
  optionSelected: {
    fontWeight: 600,
  },
});
