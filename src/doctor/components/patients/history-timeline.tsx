import { Pressable, StyleSheet, View } from 'react-native';

import type { PatientHistoryItem } from '@/doctor/api/patients';
import { ThemedText } from '@/shared/components/themed-text';
import { formatDate } from '@/doctor/components/worklist/format';
import { StatusTag } from '@/doctor/components/worklist/record-card';
import { Colors } from '@/shared/constants/theme';

type HistoryTimelineProps = {
  items: PatientHistoryItem[];
  /** Opens the record of an item. Without it the items are plain text. */
  onPressItem?: (item: PatientHistoryItem) => void;
  /** Which items can be opened; every item can when this is left out. */
  canPress?: (item: PatientHistoryItem) => boolean;
};

/** "09/10/2026 · HS-3": the date (when the backend gave one) and the record code. */
function title(item: PatientHistoryItem): string {
  return [formatDate(item.date), item.code ?? item.recordId].filter(Boolean).join(' · ');
}

/** Timeline of the patient's records on BS-23: dot and line on the left, date · record ID, tag, summary, doctor. */
export function HistoryTimeline({ items, onPressItem, canPress }: HistoryTimelineProps) {
  return (
    <View>
      {items.map((item) => {
        const pressable = Boolean(onPressItem) && (canPress ? canPress(item) : true);
        return (
        <Pressable
          key={item.recordId}
          accessibilityRole={pressable ? 'button' : undefined}
          accessibilityLabel={pressable ? `${title(item)}, ${item.summary}` : undefined}
          disabled={!pressable}
          onPress={() => onPressItem?.(item)}
          style={styles.item}>
          <View style={styles.rail}>
            <View
              style={[styles.dot, { backgroundColor: item.status === 'completed' ? Colors.success : Colors.primary }]}
            />
            <View style={styles.line} />
          </View>
          <View style={styles.body}>
            <View style={styles.head}>
              <ThemedText style={styles.title}>
                {title(item)}
              </ThemedText>
              <StatusTag status={item.status} />
            </View>
            <ThemedText themeColor="inkSecondary" style={styles.summary}>
              {item.summary}
            </ThemedText>
            <ThemedText themeColor="inkTertiary" style={styles.doctor}>
              {item.doctor}
            </ThemedText>
          </View>
        </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  item: {
    flexDirection: 'row',
    gap: 12,
  },
  rail: {
    width: 12,
    alignItems: 'center',
  },
  dot: {
    width: 12,
    height: 12,
    marginTop: 6,
    borderRadius: 6,
  },
  line: {
    flex: 1,
    width: 2,
    backgroundColor: Colors.borderSecondary,
  },
  body: {
    flex: 1,
    gap: 4,
    paddingBottom: 16,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    flex: 1,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  summary: {
    fontSize: 14,
    lineHeight: 21,
  },
  doctor: {
    fontSize: 13,
    lineHeight: 20,
  },
});
