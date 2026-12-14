import { StyleSheet, View } from 'react-native';

import type { DeletionScopeItem } from '@/admin/api/export';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

const MODE_LABEL = { delete: 'Xoá', anonymize: 'Ẩn danh hoá', retain: 'Giữ nguyên' } as const;

/**
 * One line of "PHẠM VI XOÁ" on AD-65. It cannot be toggled: the scope is fixed (ASSUMPTION, waiting for the BA).
 * A deleted group shows the purple tick as the design does; an anonymized group shows an empty box and its note.
 * Every state is also said in words.
 */
export function DeletionScopeRow({ item }: { item: DeletionScopeItem }) {
  const deleted = item.mode === 'delete';

  return (
    <View
      accessible
      accessibilityLabel={[item.label, MODE_LABEL[item.mode], item.note].filter(Boolean).join('. ')}
      style={[styles.row, deleted ? styles.rowOn : styles.rowOff]}>
      <View style={[styles.box, deleted ? styles.boxOn : styles.boxOff]}>
        {deleted ? (
          <ThemedText themeColor="onPrimary" style={styles.tick}>
            ✓
          </ThemedText>
        ) : null}
      </View>
      <View style={styles.text}>
        <ThemedText style={[styles.label, { fontWeight: deleted ? 600 : 400 }]}>{item.label}</ThemedText>
        {/* Needs designer sign-off: the word under the label ("Xoá", "Ẩn danh hoá", "Giữ nguyên") is the agent's, so a state never relies on colour. */}
        <ThemedText themeColor={deleted ? 'primary' : 'inkSecondary'} style={styles.mode}>
          {MODE_LABEL[item.mode]}
        </ThemedText>
        {item.note ? (
          <ThemedText themeColor="inkSecondary" style={styles.note}>
            {item.note}
          </ThemedText>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Design: min height 52, radius 14, padding 12 14, gap 12; a deleted group has a 2 px purple border.
  row: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
  },
  rowOn: {
    borderWidth: 2,
    borderColor: Colors.primary,
    backgroundColor: Colors.primarySoft,
  },
  rowOff: {
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
  },
  box: {
    width: 22,
    height: 22,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxOn: {
    backgroundColor: Colors.primary,
  },
  boxOff: {
    borderWidth: 1.5,
    borderColor: Colors.tagDefaultBorder,
    backgroundColor: Colors.background,
  },
  tick: {
    fontSize: 13,
    lineHeight: 16,
    fontWeight: 700,
  },
  text: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  label: {
    fontSize: 15,
    lineHeight: 22,
  },
  mode: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 500,
  },
  note: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: 400,
  },
});
