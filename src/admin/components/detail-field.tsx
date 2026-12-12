import type { ReactNode } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/shared/components/themed-text';
import { Colors, Fonts, Radius } from '@/shared/constants/theme';

/** Design: `ui-monospace, Menlo, monospace` for ids and field names. */
export const MONO_FONT = Platform.select({ ios: 'Menlo', default: Fonts?.mono });

/** The grey card of AD-51 and AD-54 that holds `DetailField` rows. */
export function DetailCard({ children }: { children: ReactNode }) {
  return <View style={styles.card}>{children}</View>;
}

type DetailFieldProps = {
  label: string;
  value: string;
};

/** A label on the left and its value on the right (AD-51 "Người thực hiện", AD-54 "Khoảng"). */
export function DetailField({ label, value }: DetailFieldProps) {
  return (
    <View accessible accessibilityLabel={`${label}: ${value}`} style={styles.field}>
      <ThemedText themeColor="inkSecondary" style={styles.label}>
        {label}
      </ThemedText>
      <ThemedText style={styles.value}>{value}</ThemedText>
    </View>
  );
}

type ChangeRowProps = {
  field: string;
  from: string;
  to: string;
};

/** One changed field of AD-51: its name, the old value struck through in red, an arrow, the new value in green. */
export function ChangeRow({ field, from, to }: ChangeRowProps) {
  return (
    <View accessible accessibilityLabel={`${field}: từ ${from} thành ${to}`} style={styles.change}>
      <ThemedText themeColor="inkSecondary" style={styles.fieldName}>
        {field}
      </ThemedText>
      <View style={styles.values}>
        <ThemedText style={[styles.before, styles.valueBox]}>{from}</ThemedText>
        <ThemedText themeColor="inkTertiary" style={styles.arrow}>
          →
        </ThemedText>
        <ThemedText style={[styles.after, styles.valueBox]}>{to}</ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Design: radius 16, 2% black fill, padding 10 14, gap 2.
  card: {
    gap: 2,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: Radius.card,
    backgroundColor: Colors.fillQuaternary,
  },
  field: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 4,
  },
  label: {
    flexShrink: 0,
    fontSize: 14,
    lineHeight: 21,
    fontWeight: 400,
  },
  value: {
    flexShrink: 1,
    textAlign: 'right',
    fontSize: 14,
    lineHeight: 21,
    fontWeight: 500,
    fontVariant: ['tabular-nums'],
  },
  change: {
    gap: 6,
  },
  fieldName: {
    fontFamily: MONO_FONT,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 400,
  },
  values: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  valueBox: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 10,
    fontSize: 13,
    lineHeight: 20,
    overflow: 'hidden',
  },
  before: {
    backgroundColor: Colors.errorSoft,
    textDecorationLine: 'line-through',
    fontWeight: 400,
  },
  after: {
    backgroundColor: Colors.successSoft,
    fontWeight: 600,
  },
  arrow: {
    fontSize: 16,
    lineHeight: 16,
    fontWeight: 400,
  },
});
