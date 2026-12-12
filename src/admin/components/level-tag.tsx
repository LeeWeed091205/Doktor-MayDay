import { StyleSheet, View } from 'react-native';

import type { SafetyLevel } from '@/admin/api/overview';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors, Radius } from '@/shared/constants/theme';

const PALETTE: Record<SafetyLevel, { background: string; border: string; ink: string }> = {
  CRITICAL: { background: Colors.errorSoft, border: Colors.errorBorderStrong, ink: Colors.error },
  RED: { background: Colors.tagNewBg, border: Colors.tagNewBorder, ink: Colors.tagNewText },
  EARLY: { background: Colors.tagGoldBg, border: Colors.tagGoldBorder, ink: Colors.tagGoldText },
};

type LevelTagProps = {
  level: SafetyLevel;
};

/** Alert level of AD-12. The word is the signal; the colour only backs it up. */
export function LevelTag({ level }: LevelTagProps) {
  const palette = PALETTE[level];

  return (
    <View style={[styles.tag, { backgroundColor: palette.background, borderColor: palette.border }]}>
      <ThemedText style={[styles.label, { color: palette.ink }]}>{level}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  // Design: 22 px high, padding 0 7, radius 4, 12/20 text, 1 px border.
  tag: {
    height: 22,
    paddingHorizontal: 7,
    borderRadius: Radius.tag,
    borderWidth: 1,
    justifyContent: 'center',
  },
  label: {
    fontSize: 12,
    lineHeight: 20,
    fontWeight: 400,
  },
});
