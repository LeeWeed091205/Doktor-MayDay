import { Pressable, ScrollView, StyleSheet } from 'react-native';

import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

export type RecordTab = 'overview' | 'clinical' | 'exams' | 'home' | 'files';

const TABS: { id: RecordTab; label: string }[] = [
  { id: 'overview', label: 'Tổng quan' },
  { id: 'clinical', label: 'Bệnh án lâm sàng' },
  { id: 'exams', label: 'Phiên khám' },
  { id: 'home', label: 'Diễn biến tại nhà' },
  { id: 'files', label: 'Tệp' },
];

type RecordTabsProps = {
  value: RecordTab;
  onChange: (tab: RecordTab) => void;
};

/**
 * The five tabs of D3. Drawn like the tabs of the patient profile (BS-23), a 3 px primary underline on the selected one,
 * but scrolling sideways: five Vietnamese labels do not fit a phone's width.
 */
export function RecordTabs({ value, onChange }: RecordTabsProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityRole="tablist"
      style={styles.bar}
      contentContainerStyle={styles.row}>
      {TABS.map((tab) => {
        const selected = tab.id === value;
        return (
          <Pressable
            key={tab.id}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => onChange(tab.id)}
            style={[styles.tab, selected && styles.selected]}>
            <ThemedText
              themeColor={selected ? 'primary' : 'inkSecondary'}
              numberOfLines={1}
              style={[styles.label, selected && styles.labelSelected]}>
              {tab.label}
            </ThemedText>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexGrow: 0,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSecondary,
  },
  row: {
    gap: 4,
    paddingHorizontal: 16,
  },
  tab: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  selected: {
    borderBottomWidth: 3,
    borderBottomColor: Colors.primary,
  },
  label: {
    fontSize: 14,
    lineHeight: 22,
    fontWeight: 500,
  },
  labelSelected: {
    fontWeight: 600,
  },
});
