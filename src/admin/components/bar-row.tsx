import { Platform, StyleSheet, View } from 'react-native';

import { formatPercent } from '@/admin/logic/format';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors, Fonts } from '@/shared/constants/theme';

type BarRowProps = {
  label: string;
  /** 0 to 100: the share drawn by the bar and, unless `valueLabel` is given, the number at the right. */
  percent: number;
  /** Replaces the number, e.g. "1.032 / 1.274" (AD-13). */
  valueLabel?: string;
  /** Colour of the bar and the number. */
  color?: string;
  /** Field names such as `ket_qua_ige_toan_phan`. */
  monospace?: boolean;
  /** AD-11 "Trường thiếu nhiều nhất" draws only label and number. */
  showBar?: boolean;
};

/** A label with its number and a thin bar under it: the lines of AD-11 and AD-13. */
export function BarRow({
  label,
  percent,
  valueLabel,
  color = Colors.primary,
  monospace = false,
  showBar = true,
}: BarRowProps) {
  const text = valueLabel ?? formatPercent(percent, 0);
  const width = Math.min(100, Math.max(0, percent));

  return (
    <View accessible accessibilityLabel={`${label}: ${text}`} style={showBar ? styles.withBar : undefined}>
      <View style={styles.line}>
        <ThemedText style={[styles.label, monospace && styles.mono]}>{label}</ThemedText>
        <ThemedText style={[styles.value, { color }]}>{text}</ThemedText>
      </View>
      {showBar ? (
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${width}%`, backgroundColor: color }]} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  withBar: {
    gap: 6,
  },
  line: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  label: {
    flexShrink: 1,
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 400,
  },
  // Design: `ui-monospace, Menlo, monospace`.
  mono: {
    fontFamily: Platform.select({ ios: 'Menlo', default: Fonts?.mono }),
  },
  value: {
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 600,
    fontVariant: ['tabular-nums'],
  },
  track: {
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.fillTertiary,
  },
  fill: {
    height: '100%',
    borderRadius: 4,
  },
});
