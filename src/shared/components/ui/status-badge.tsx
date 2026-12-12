import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/shared/components/themed-text';
import { Colors, Radius, Spacing, type ThemeColor } from '@/shared/constants/theme';

export type StatusTone = 'neutral' | 'info' | 'success' | 'warning' | 'error';

export type StatusBadgeProps = {
  /** Always rendered: status must never be conveyed by color alone. */
  label: string;
  tone?: StatusTone;
};

/**
 * Contrast (WCAG, normal text needs 4.5:1): `warning` on `warningSoft` (3.34) and `success` on `surface` (3.08)
 * fail as text colors, so warning and success keep the tone in the dot, background and border and use `text`
 * for the label. Neutral, info and error label colors pass (5.28, 6.49, 5.07).
 * There is no soft success/info background in the design, so those use `surface` / `primarySoft`.
 */
const TONES: Record<StatusTone, { background: ThemeColor; border: ThemeColor; dot: ThemeColor; text: ThemeColor }> = {
  neutral: { background: 'surface', border: 'surface', dot: 'textSecondary', text: 'textSecondary' },
  info: { background: 'primarySoft', border: 'primaryBorder', dot: 'primary', text: 'primary' },
  success: { background: 'surface', border: 'surface', dot: 'success', text: 'text' },
  warning: { background: 'warningSoft', border: 'warningBorder', dot: 'warning', text: 'text' },
  error: { background: 'errorSoft', border: 'errorBorder', dot: 'error', text: 'error' },
};

export function StatusBadge({ label, tone = 'neutral' }: StatusBadgeProps) {
  const palette = TONES[tone];

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: Colors[palette.background], borderColor: Colors[palette.border] },
      ]}>
      <View style={[styles.dot, { backgroundColor: Colors[palette.dot] }]} />
      <ThemedText themeColor={palette.text} style={styles.label}>
        {label}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.one,
    paddingHorizontal: Spacing.two,
    borderWidth: 1,
    borderRadius: Radius.tag,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  label: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: 600,
  },
});
