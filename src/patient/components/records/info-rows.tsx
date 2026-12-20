import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/shared/components/themed-text';

export type InfoRow = { label: string; value: string | null | undefined };

/** Label over value, one pair per row, for the read-only screens P12 to P14. A row with no value is hidden. */
export function InfoRows({ rows }: { rows: InfoRow[] }) {
  const filled = rows.filter((row) => row.value != null && row.value.trim() !== '');
  if (filled.length === 0) return null;
  return (
    <View style={styles.list}>
      {filled.map((row) => (
        <View key={row.label} style={styles.row}>
          <ThemedText themeColor="inkTertiary" style={styles.label}>
            {row.label}
          </ThemedText>
          <ThemedText style={styles.value}>{row.value}</ThemedText>
        </View>
      ))}
    </View>
  );
}

/** "Có", "Không", or null when the question was not answered. */
export function yesNo(value: boolean | null): string | null {
  return value == null ? null : value ? 'Có' : 'Không';
}

const styles = StyleSheet.create({
  list: {
    gap: 10,
  },
  row: {
    gap: 2,
  },
  label: {
    fontSize: 13,
    lineHeight: 18,
  },
  value: {
    fontSize: 15,
    lineHeight: 22,
  },
});
