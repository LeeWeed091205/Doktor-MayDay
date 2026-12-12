import { ScrollView, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

export type RecordSection = 'A' | 'B' | 'D' | 'C';

const SECTIONS: { key: RecordSection; label: string }[] = [
  { key: 'A', label: 'A. Hành chính' },
  { key: 'B', label: 'B. Chuyên môn' },
  { key: 'D', label: 'D. Ảnh' },
  { key: 'C', label: 'C. Tái khám' },
];

type SectionChipsProps = {
  active: RecordSection;
};

/** The four section chips under the patient strip (A · B · D · C); they show where the step belongs and are not buttons. */
export function SectionChips({ active }: SectionChipsProps) {
  return (
    <View style={styles.wrap}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        accessibilityLabel={`Phần ${active}`}
        contentContainerStyle={styles.row}>
        {SECTIONS.map((section) => {
          const selected = section.key === active;
          return (
            <View key={section.key} style={[styles.chip, selected ? styles.chipSelected : styles.chipIdle]}>
              <ThemedText
                themeColor={selected ? 'onPrimary' : 'inkSecondary'}
                style={[styles.label, selected && styles.labelSelected]}>
                {section.label}
              </ThemedText>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginTop: 10,
  },
  row: {
    gap: 8,
    paddingHorizontal: 16,
    paddingBottom: 10,
  },
  chip: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 18,
  },
  chipSelected: {
    backgroundColor: Colors.primary,
    // Design: 0 6px 14px -6px rgba(75,75,163,0.6).
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.6,
    shadowRadius: 6,
    elevation: 3,
  },
  chipIdle: {
    backgroundColor: Colors.surface,
  },
  label: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 500,
  },
  labelSelected: {
    fontWeight: 600,
  },
});
