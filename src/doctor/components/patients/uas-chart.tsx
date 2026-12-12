import { StyleSheet, View } from 'react-native';

import type { UasWeek } from '@/doctor/api/patients';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

const SCALE_MAX = 42;

/** Bar colour by UAS7 band: up to 15 controlled (primary), 16-27 moderate (amber), 28-42 severe (red). */
export function uasColor(score: number): string {
  if (score <= 15) {
    return Colors.primary;
  }
  return score <= 27 ? Colors.chartAmber : Colors.chartRed;
}

const LEGEND = [
  { color: Colors.primary, label: 'Nhẹ / kiểm soát (≤15)' },
  { color: Colors.chartAmber, label: 'Trung bình (16–27)' },
  { color: Colors.chartRed, label: 'Nặng (28–42)' },
];

type UasChartProps = {
  weeks: UasWeek[];
};

/** Bar chart of the last weeks on BS-24 (scale 0–42), with a legend of the three bands. */
export function UasChart({ weeks }: UasChartProps) {
  const summary = weeks.map((week) => `${week.week}: ${week.score}`).join(', ');

  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <ThemedText style={styles.title}>{weeks.length} tuần gần nhất</ThemedText>
        <ThemedText themeColor="inkTertiary" style={styles.scale}>
          Thang 0–{SCALE_MAX}
        </ThemedText>
      </View>

      <View accessible accessibilityLabel={`Biểu đồ UAS7 theo tuần. ${summary}`} style={styles.chart}>
        <View style={styles.bars}>
          {weeks.map((week) => (
            <View key={week.week} style={styles.column}>
              <ThemedText themeColor="inkSecondary" style={styles.value}>
                {week.score}
              </ThemedText>
              <View
                style={[
                  styles.bar,
                  { height: `${Math.min(week.score / SCALE_MAX, 1) * 100}%`, backgroundColor: uasColor(week.score) },
                ]}
              />
            </View>
          ))}
        </View>
        <View style={styles.labels}>
          {weeks.map((week) => (
            <ThemedText key={week.week} themeColor="inkTertiary" style={styles.label}>
              {week.week}
            </ThemedText>
          ))}
        </View>
      </View>

      <View style={styles.legend}>
        {LEGEND.map((item) => (
          <View key={item.label} style={styles.legendItem}>
            <View style={[styles.swatch, { backgroundColor: item.color }]} />
            <ThemedText themeColor="inkSecondary" style={styles.legendText}>
              {item.label}
            </ThemedText>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 12,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
  },
  head: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  title: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  scale: {
    fontSize: 13,
    lineHeight: 20,
  },
  chart: {
    gap: 12,
  },
  // ASSUMPTION [Unverified]: the axis line is `--ant-color-border` in the design (not defined there); `fill` is the
  // closest token.
  bars: {
    height: 150,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderBottomColor: Colors.fill,
  },
  column: {
    flex: 1,
    height: '100%',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 4,
  },
  value: {
    fontSize: 11,
    lineHeight: 16,
    fontWeight: 600,
  },
  bar: {
    width: '100%',
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
  },
  labels: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 4,
  },
  label: {
    flex: 1,
    textAlign: 'center',
    fontSize: 11,
    lineHeight: 16,
  },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  swatch: {
    width: 10,
    height: 10,
    borderRadius: 2,
  },
  legendText: {
    fontSize: 12,
    lineHeight: 18,
  },
});
