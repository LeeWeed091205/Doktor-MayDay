import { StyleSheet, View } from 'react-native';

import type { LabFlagTone, LabHisValue, LabOrder } from '@/doctor/api/attachments';
import { LabStatusTag } from '@/doctor/components/attachments/lab-status-tag';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

const FLAG_COLOR: Record<LabFlagTone, string> = {
  normal: Colors.success,
  abnormal: Colors.error,
  note: Colors.inkTertiary,
};

/** One ordered test of BS-38: name and status tag, value, then the flag line and the time of the result. */
export function LabResultCard({ order }: { order: LabOrder }) {
  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <ThemedText style={styles.name}>{order.name}</ThemedText>
        <LabStatusTag status={order.status} />
      </View>
      <ThemedText style={styles.value}>{order.valueText}</ThemedText>
      <View style={styles.foot}>
        <ThemedText style={[styles.flag, { color: FLAG_COLOR[order.flagTone] }]}>{order.flagLabel}</ThemedText>
        {order.resultAt ? (
          <ThemedText themeColor="inkTertiary" style={styles.time}>
            {order.resultAt}
          </ThemedText>
        ) : null}
      </View>
    </View>
  );
}

/** Values the hospital system sent (BS-38 "CHỈ SỐ TỪ HIS"): name, high flag, value and unit. */
export function HisValues({ values }: { values: LabHisValue[] }) {
  return (
    <View style={styles.his}>
      {values.map((value, index) => (
        <View key={value.name} style={[styles.hisRow, index < values.length - 1 && styles.hisDivider]}>
          <ThemedText themeColor="inkSecondary" style={styles.hisName}>
            {value.name}
          </ThemedText>
          {value.flag ? <ThemedText style={styles.hisFlag}>{value.flag}</ThemedText> : null}
          <ThemedText style={styles.hisValue}>
            {value.value} {value.unit}
          </ThemedText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 4,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  name: {
    flex: 1,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  value: {
    fontSize: 15,
    lineHeight: 22,
  },
  foot: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  flag: {
    flex: 1,
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 600,
  },
  time: {
    fontSize: 13,
    lineHeight: 20,
  },
  // The design pulls the block 8 px up under its label.
  his: {
    marginTop: -8,
    paddingHorizontal: 14,
    paddingVertical: 2,
    borderRadius: 12,
    backgroundColor: Colors.fillQuaternary,
  },
  hisRow: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 8,
  },
  hisDivider: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSecondary,
  },
  hisName: {
    flex: 1,
    fontSize: 14,
    lineHeight: 22,
  },
  hisFlag: {
    color: Colors.error,
    fontSize: 14,
    lineHeight: 22,
    fontWeight: 600,
  },
  hisValue: {
    fontSize: 14,
    lineHeight: 22,
    fontWeight: 500,
  },
});
