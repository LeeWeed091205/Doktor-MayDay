import { Pressable, StyleSheet, View } from 'react-native';

import { AntIcon } from '@/shared/components/icons/ant-icon';
import type { AntIconName } from '@/shared/components/icons/ant-icon-paths';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

type AdminMenuRowProps = {
  icon: AntIconName;
  label: string;
  hint?: string;
  /** The sign-out row of AD-70: red tile and label. */
  destructive?: boolean;
  /** Tile fill and icon colour: AD-70 gives each row its own tint. Defaults to purple, or red when `destructive`. */
  tile?: { background: string; ink: string };
  /** A row with no screen behind it yet is drawn the same but does nothing when pressed (and is not a button). */
  onPress?: () => void;
};

/**
 * A row of the AD-70 menu: a 40 px tinted tile, the label, an optional grey hint and a chevron. Unlike the doctor's
 * `MenuRow` the destructive row also draws the chevron, as AD-70 does.
 */
export function AdminMenuRow({ icon, label, hint, destructive = false, tile, onPress }: AdminMenuRowProps) {
  const palette = tile ?? (destructive ? { background: Colors.errorSoft, ink: Colors.error } : { background: Colors.primarySoft, ink: Colors.primary });

  const body = (
    <>
      <View style={[styles.tile, { backgroundColor: palette.background }]}>
        <AntIcon name={icon} size={18} color={palette.ink} />
      </View>
      <View style={styles.text}>
        <ThemedText numberOfLines={1} themeColor={destructive ? 'error' : 'text'} style={styles.label}>
          {label}
        </ThemedText>
        {hint ? (
          <ThemedText numberOfLines={1} themeColor="inkTertiary" style={styles.hint}>
            {hint}
          </ThemedText>
        ) : null}
      </View>
      <ThemedText themeColor="inkTertiary" style={styles.chevron}>
        ›
      </ThemedText>
    </>
  );

  if (!onPress) {
    return (
      <View accessible accessibilityLabel={hint ? `${label}. ${hint}` : label} style={styles.row}>
        {body}
      </View>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={hint ? `${label}. ${hint}` : label}
      onPress={onPress}
      style={styles.row}>
      {body}
    </Pressable>
  );
}

const styles = StyleSheet.create({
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
  },
  text: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  label: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 500,
  },
  hint: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 400,
  },
  chevron: {
    fontSize: 20,
    lineHeight: 20,
    fontWeight: 400,
  },
});
