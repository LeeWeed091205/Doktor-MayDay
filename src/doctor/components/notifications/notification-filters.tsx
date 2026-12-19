import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { NP } from '@/doctor/components/notifications/notification-palette';
import { ThemedText } from '@/shared/components/themed-text';

export type NotificationFilterValue = 'all' | 'alerts' | 'unread';

const OPTIONS: { value: NotificationFilterValue; label: string }[] = [
  { value: 'all', label: 'Tất cả' },
  { value: 'alerts', label: 'Cảnh báo' },
  { value: 'unread', label: 'Chưa xem' },
];

type NotificationFiltersProps = {
  value: NotificationFilterValue;
  counts: Record<NotificationFilterValue, number>;
  onChange: (value: NotificationFilterValue) => void;
};

/**
 * Filter chips "Tất cả / Cảnh báo / Chưa xem" with a count badge each. The chosen chip is flat purple on a hard 2 px edge;
 * the "Chưa xem" badge is orange while it has something to show and its chip is not chosen. The row scrolls sideways when
 * it does not fit.
 */
export function NotificationFilters({ value, counts, onChange }: NotificationFiltersProps) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      <View accessibilityRole="radiogroup" accessibilityLabel="Lọc thông báo" style={styles.group}>
        {OPTIONS.map((option) => {
          const selected = option.value === value;
          const count = counts[option.value];
          const hot = option.value === 'unread' && count > 0 && !selected;
          return (
            <View key={option.value} style={[styles.edge, selected && styles.edgeOn]}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${option.label}, ${count}`}
                accessibilityState={{ selected }}
                onPress={() => onChange(option.value)}
                style={[styles.chip, selected ? styles.chipOn : styles.chipOff]}>
                <ThemedText style={[styles.label, { color: selected ? '#FFFFFF' : NP.chipText }]}>{option.label}</ThemedText>
                <View style={[styles.badge, selected ? styles.badgeOn : hot ? styles.badgeHot : styles.badgeIdle]}>
                  <ThemedText
                    style={[styles.badgeText, { color: selected ? '#FFFFFF' : hot ? NP.ink : NP.purpleDeep }]}>
                    {count}
                  </ThemedText>
                </View>
              </Pressable>
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: {
    paddingBottom: 2,
  },
  group: {
    flexDirection: 'row',
    gap: 8,
  },
  edge: {
    borderRadius: 12,
    paddingBottom: 2,
  },
  edgeOn: {
    backgroundColor: NP.purpleShade,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  chipOn: {
    backgroundColor: NP.purple,
    borderColor: NP.purple,
  },
  chipOff: {
    backgroundColor: '#FFFFFF',
    borderColor: NP.chipBorder,
  },
  label: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  badge: {
    minWidth: 20,
    paddingHorizontal: 5,
    borderRadius: 6,
    alignItems: 'center',
  },
  badgeIdle: {
    backgroundColor: NP.badge,
  },
  badgeOn: {
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  badgeHot: {
    backgroundColor: NP.orange,
  },
  badgeText: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 700,
  },
});
