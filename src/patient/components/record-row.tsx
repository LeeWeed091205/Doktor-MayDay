import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AntIcon } from '@/shared/components/icons/ant-icon';
import type { AntIconName } from '@/shared/components/icons/ant-icon-paths';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

type RecordRowProps = {
  icon: AntIconName;
  /** Tile fill and icon colour: the design gives each row its own tint. */
  tile: { background: string; ink: string };
  title: string;
  subtitle?: string;
  /** The logout row of BN-66: red title. */
  danger?: boolean;
  /** Replaces the chevron (a switch, a time chip, a grey word). A row with `trailing` and no `onPress` is a plain row. */
  trailing?: ReactNode;
  /** A row with no screen behind it yet is drawn the same but does nothing when pressed. */
  onPress?: () => void;
};

/** A list row of BN-64, BN-66 and BN-67: a 36 px tinted tile, the title, an optional grey second line and a chevron. */
export function RecordRow({ icon, tile, title, subtitle, danger = false, trailing, onPress }: RecordRowProps) {
  const body = (
    <>
      <View style={[styles.tile, { backgroundColor: tile.background }]}>
        <AntIcon name={icon} size={18} color={tile.ink} />
      </View>
      <View style={styles.text}>
        <ThemedText themeColor={danger ? 'error' : 'text'} style={styles.title}>
          {title}
        </ThemedText>
        {subtitle ? (
          <ThemedText themeColor="inkTertiary" style={styles.subtitle}>
            {subtitle}
          </ThemedText>
        ) : null}
      </View>
      {trailing !== undefined ? (
        trailing
      ) : (
        <ThemedText themeColor="inkTertiary" style={styles.chevron}>
          ›
        </ThemedText>
      )}
    </>
  );

  // A row that carries its own control (a switch) must not be one accessible button that hides the control.
  if (trailing !== undefined && !onPress) {
    return <View style={styles.row}>{body}</View>;
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={subtitle ? `${title}. ${subtitle}` : title}
      accessibilityState={{ disabled: !onPress }}
      disabled={!onPress}
      onPress={onPress}
      style={styles.row}>
      {body}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSecondary,
  },
  tile: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    flex: 1,
    minWidth: 0,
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
    fontWeight: 400,
  },
});
