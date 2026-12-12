import { Pressable, StyleSheet, View } from 'react-native';

import type { CatalogValue } from '@/admin/api/templates';
import { MONO_FONT } from '@/admin/components/detail-field';
import { StatusTag } from '@/admin/components/user-row';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

type CatalogValueRowProps = {
  value: CatalogValue;
  onPress: () => void;
};

/**
 * A row of AD-36: the label, the code in mono type, "Đã ẩn" (a tag, so not only the faded row) and "›". The design also draws a
 * drag handle "⋮⋮" at the left; it is not drawn here (no drag and drop on mobile).
 */
export function CatalogValueRow({ value, onPress }: CatalogValueRowProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${value.label}, mã ${value.code}${value.hidden ? ', đã ẩn' : ''}`}
      onPress={onPress}
      style={({ pressed }) => [styles.row, value.hidden && styles.hidden, pressed && styles.pressed]}>
      <View style={styles.text}>
        <ThemedText style={styles.label}>{value.label}</ThemedText>
        <ThemedText themeColor="inkTertiary" style={styles.code}>
          {value.code}
        </ThemedText>
      </View>
      {value.hidden ? <StatusTag label="Đã ẩn" tone="default" /> : null}
      <ThemedText themeColor="inkTertiary" style={styles.arrow}>
        ›
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // Design: min height 56, gap 12, a 1 px line under the row; a hidden row is at 55 % opacity.
  row: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSecondary,
  },
  hidden: {
    opacity: 0.55,
  },
  pressed: {
    backgroundColor: Colors.fillQuaternary,
  },
  text: {
    flex: 1,
  },
  label: {
    fontSize: 15,
    lineHeight: 22,
  },
  code: {
    fontFamily: MONO_FONT,
    fontSize: 12,
    lineHeight: 18,
  },
  arrow: {
    fontSize: 20,
    lineHeight: 20,
  },
});
