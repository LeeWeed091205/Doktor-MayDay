import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

export type StatTone = 'green' | 'amber' | 'red' | 'orange' | 'yellow' | 'primary' | 'onPrimary';

// Fill and number colour of each tint. `onPrimary` is the translucent tile on the purple card of AD-10.
const PALETTE: Record<StatTone, { background: string; value: string }> = {
  green: { background: Colors.successSoft, value: Colors.success },
  amber: { background: Colors.warningSoft, value: Colors.warning },
  red: { background: Colors.errorSoft, value: Colors.error },
  orange: { background: Colors.tagNewBg, value: Colors.tagNewText },
  yellow: { background: Colors.tagGoldBg, value: Colors.tagGoldText },
  primary: { background: Colors.primarySoft, value: Colors.primary },
  onPrimary: { background: Colors.worklistHeroStatFill, value: Colors.onPrimary },
};

type StatTileProps = {
  label: string;
  value: string;
  /** Grey line under the number, e.g. "↓ 0,6% so tuần trước". */
  caption?: string;
  tone?: StatTone;
};

/** A figure with its label: the summary tiles of AD-10 (on the purple card), AD-11, AD-12 and AD-13. */
export function StatTile({ label, value, caption, tone = 'primary' }: StatTileProps) {
  const palette = PALETTE[tone];
  const onPrimary = tone === 'onPrimary';

  return (
    <View
      accessible
      accessibilityLabel={caption ? `${label}: ${value}. ${caption}` : `${label}: ${value}`}
      style={[styles.tile, onPrimary ? styles.tileOnPrimary : styles.tilePlain, { backgroundColor: palette.background }]}>
      <ThemedText
        themeColor={onPrimary ? 'onPrimarySoft' : 'inkSecondary'}
        style={onPrimary ? styles.labelOnPrimary : styles.label}>
        {label}
      </ThemedText>
      <ThemedText style={[onPrimary ? styles.valueOnPrimary : styles.value, { color: palette.value }]}>{value}</ThemedText>
      {caption ? (
        <ThemedText themeColor="inkTertiary" style={styles.caption}>
          {caption}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  // Design: radius 16, padding 12 14, no border.
  tilePlain: {
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 16,
  },
  // Design (AD-10): white at 12 % with a white 18 % border, radius 14, padding 10 12.
  tileOnPrimary: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.worklistHeroRing,
  },
  label: {
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 400,
  },
  labelOnPrimary: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 400,
  },
  value: {
    fontSize: 24,
    lineHeight: 32,
    fontWeight: 700,
    fontVariant: ['tabular-nums'],
  },
  valueOnPrimary: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: 700,
    fontVariant: ['tabular-nums'],
  },
  caption: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 400,
  },
});
