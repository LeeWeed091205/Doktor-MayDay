import { Pressable, StyleSheet, View } from 'react-native';

import type { TemplateVersionItem } from '@/admin/api/templates';
import { MONO_FONT } from '@/admin/components/detail-field';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

type VersionRowProps = {
  item: TemplateVersionItem;
  /** When it is missing the row is plain text and draws no "›". */
  onPress?: () => void;
};

/** A row of "LỊCH SỬ VERSION" (AD-31): the version in mono type, one line about it and a "›". */
export function VersionRow({ item, onPress }: VersionRowProps) {
  const content = (
    <>
      <ThemedText themeColor="primary" style={styles.version}>
        {item.version}
      </ThemedText>
      <ThemedText style={styles.note}>{item.note}</ThemedText>
      {onPress ? (
        <ThemedText themeColor="inkTertiary" style={styles.arrow}>
          ›
        </ThemedText>
      ) : null}
    </>
  );

  if (!onPress) {
    return (
      <View accessible accessibilityLabel={`${item.version}, ${item.note}`} style={styles.row}>
        {content}
      </View>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${item.version}, ${item.note}`}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // Design: gap 12, min height 52, a 1 px light line under each row.
  row: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSecondary,
  },
  pressed: {
    backgroundColor: Colors.fillQuaternary,
  },
  // Design: mono 14/600 in purple, 40 px wide.
  version: {
    width: 40,
    fontFamily: MONO_FONT,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 600,
  },
  note: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 400,
  },
  arrow: {
    fontSize: 20,
    lineHeight: 20,
  },
});
