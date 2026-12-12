import { Pressable, StyleSheet, View } from 'react-native';

import { AntIcon } from '@/shared/components/icons/ant-icon';
import type { AntIconName } from '@/shared/components/icons/ant-icon-paths';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

type MappingRowProps = {
  icon: AntIconName;
  title: string;
  subtitle: string;
  /** Without it the row is plain content (not a button) but still draws the chevron, as AD-60 does for every row. */
  onPress?: () => void;
};

/** One row of "ÁNH XẠ TRƯỜNG" on AD-60: a 40 px purple tile, the title, a grey line and a chevron. */
export function MappingRow({ icon, title, subtitle, onPress }: MappingRowProps) {
  const body = (
    <>
      <View style={styles.tile}>
        <AntIcon name={icon} size={18} color={Colors.primary} />
      </View>
      <View style={styles.text}>
        <ThemedText numberOfLines={1} style={styles.title}>
          {title}
        </ThemedText>
        <ThemedText numberOfLines={1} themeColor="inkTertiary" style={styles.subtitle}>
          {subtitle}
        </ThemedText>
      </View>
      <ThemedText themeColor="inkTertiary" style={styles.chevron}>
        ›
      </ThemedText>
    </>
  );

  if (!onPress) {
    return (
      <View accessible accessibilityLabel={`${title}. ${subtitle}`} style={styles.row}>
        {body}
      </View>
    );
  }

  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${title}. ${subtitle}`} onPress={onPress} style={styles.row}>
      {body}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // Design: min height 60, gap 12, a 1 px line under the row.
  row: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSecondary,
  },
  tile: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primarySoft,
  },
  text: {
    flex: 1,
    gap: 1,
  },
  title: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 500,
  },
  subtitle: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 400,
  },
  chevron: {
    fontSize: 20,
    lineHeight: 20,
  },
});
