import { Pressable, StyleSheet, View } from 'react-native';

import { SourceTag } from '@/patient/components/record/question-view';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

export type SectionRowData = {
  id: string;
  /** The number in the circle: 2 for A.2, 10 for B.10. */
  number: number;
  /** "A.2 Biểu hiện tại Da", as the design prints it. */
  title: string;
  /** "Theo B.2", "MỚI". */
  tag?: string;
  done: boolean;
  /** The section the main button continues with. */
  current: boolean;
};

type SectionListProps = {
  rows: SectionRowData[];
  /** 46 on BN-A00, 44 on BN-B00. */
  rowHeight?: number;
  /** Space between the rows: 2 on BN-A00, none on BN-B00. */
  gap?: number;
  onPress: (id: string) => void;
};

/** The list of sections of the map (BN-A00, BN-B00): a green tick when done, the next one tinted, a chevron on the rest. */
export function SectionList({ rows, rowHeight = 46, gap = 2, onPress }: SectionListProps) {
  return (
    <View style={{ gap }}>
      {rows.map((row) => (
        <Pressable
          key={row.id}
          accessibilityRole="button"
          accessibilityLabel={row.done ? `${row.title}, đã xong` : row.title}
          onPress={() => onPress(row.id)}
          style={[styles.row, { minHeight: rowHeight }, row.current && styles.rowCurrent]}>
          <View style={[styles.circle, row.done && styles.circleDone, row.current && styles.circleCurrent]}>
            <ThemedText
              themeColor={row.done || row.current ? 'onPrimary' : 'inkSecondary'}
              style={row.done ? styles.tick : styles.number}>
              {row.done ? '✓' : row.number}
            </ThemedText>
          </View>
          <ThemedText themeColor={row.current ? 'primary' : 'text'} style={[styles.title, row.current && styles.titleCurrent]}>
            {row.title}
          </ThemedText>
          {row.tag ? <SourceTag label={row.tag} /> : null}
          {row.done ? null : (
            <ThemedText themeColor="inkTertiary" style={styles.chevron}>
              ›
            </ThemedText>
          )}
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 4,
  },
  // Design: the next section is a tinted pill that reaches 6 px past the list on both sides.
  rowCurrent: {
    marginHorizontal: -6,
    paddingHorizontal: 10,
    borderRadius: 12,
    backgroundColor: Colors.primarySoft,
  },
  circle: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: Colors.fillTertiary,
  },
  circleDone: {
    backgroundColor: Colors.chartGreen,
  },
  circleCurrent: {
    backgroundColor: Colors.primary,
  },
  number: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: 700,
  },
  tick: {
    fontSize: 14,
    lineHeight: 18,
    fontWeight: 700,
  },
  title: {
    flex: 1,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 400,
  },
  titleCurrent: {
    fontWeight: 600,
  },
  chevron: {
    fontSize: 20,
    lineHeight: 20,
    fontWeight: 400,
  },
});
