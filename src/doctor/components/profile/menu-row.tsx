import { Pressable, StyleSheet, View } from 'react-native';

import { AntIcon } from '@/shared/components/icons/ant-icon';
import type { AntIconName } from '@/shared/components/icons/ant-icon-paths';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

type MenuRowProps = {
  icon: AntIconName;
  label: string;
  /** Right-aligned hint before the arrow, e.g. "Lớn". */
  hint?: string;
  /** The logout row: red tile and label, no arrow. */
  destructive?: boolean;
  /** A row without `onPress` is display only. */
  onPress?: () => void;
};

/** One row of the BS-60 menu: icon tile, label, optional hint and arrow. */
export function MenuRow({ icon, label, hint, destructive = false, onPress }: MenuRowProps) {
  const content = (
    <>
      <View style={[styles.tile, { backgroundColor: destructive ? Colors.errorSoft : Colors.primarySoft }]}>
        <AntIcon name={icon} size={20} color={destructive ? Colors.error : Colors.primary} />
      </View>
      <ThemedText style={[styles.label, destructive && styles.destructiveLabel]}>{label}</ThemedText>
      {hint ? (
        <ThemedText themeColor="inkTertiary" style={styles.hint}>
          {hint}
        </ThemedText>
      ) : null}
      {destructive ? null : <AntIcon name="RightOutlined" size={14} color={Colors.inkTertiary} />}
    </>
  );

  if (!onPress) {
    return <View style={styles.row}>{content}</View>;
  }

  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={styles.row}>
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 52,
  },
  tile: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    flex: 1,
    fontSize: 16,
    lineHeight: 24,
  },
  destructiveLabel: {
    color: Colors.error,
    fontWeight: 500,
  },
  hint: {
    fontSize: 14,
    lineHeight: 22,
  },
});
