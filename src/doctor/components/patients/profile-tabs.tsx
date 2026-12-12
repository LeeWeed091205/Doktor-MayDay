import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

export type ProfileTab = 'history' | 'uas7' | 'lesions';

const TABS: { id: ProfileTab; label: string }[] = [
  { id: 'history', label: 'Lịch sử' },
  { id: 'uas7', label: 'UAS7' },
  { id: 'lesions', label: 'Tổn thương' },
];

type ProfileTabsProps = {
  value: ProfileTab;
  onChange: (tab: ProfileTab) => void;
};

/** Three tabs under the counters of BS-23: the selected one has a 3 px primary underline. */
export function ProfileTabs({ value, onChange }: ProfileTabsProps) {
  return (
    <View accessibilityRole="tablist" style={styles.row}>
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
              style={[styles.label, selected && styles.labelSelected]}>
              {tab.label}
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSecondary,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    minHeight: 44,
  },
  selected: {
    borderBottomWidth: 3,
    borderBottomColor: Colors.primary,
  },
  label: {
    fontSize: 15,
    lineHeight: 22,
  },
  labelSelected: {
    fontWeight: 600,
  },
});
