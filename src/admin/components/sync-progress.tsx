import { StyleSheet, View } from 'react-native';

import type { HisSyncJob } from '@/admin/api/his';
import { formatInt } from '@/admin/logic/format';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

type SyncProgressBlockProps = {
  job: HisSyncJob;
};

// Needs designer sign-off: the titles of the finished and stopped states are the agent's wording; AD-61 draws only the running one.
function titleOf(job: HisSyncJob): string {
  if (job.status === 'completed') {
    return 'Đã hoàn tất · 100%';
  }
  if (job.status === 'stopped') {
    return `Đã dừng · ${job.percent}%`;
  }
  return `Đang đồng bộ · ${job.percent}%`;
}

type BarProps = {
  label: string;
  value: number;
  share: number;
  color: string;
  icon: 'CheckCircleFilled' | 'CloseCircleFilled';
};

function Bar({ label, value, share, color, icon }: BarProps) {
  return (
    <View accessible accessibilityLabel={`${label} ${formatInt(value)}`} style={styles.bar}>
      <View style={styles.barHead}>
        <View style={styles.barLabel}>
          <AntIcon name={icon} size={14} color={color} />
          <ThemedText style={styles.barText}>{label}</ThemedText>
        </View>
        <ThemedText style={[styles.barValue, { color }]}>{formatInt(value)}</ThemedText>
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${Math.min(100, share)}%`, backgroundColor: color }]} />
      </View>
    </View>
  );
}

/** AD-61: the progress card of a manual sync: ring and title, then two bars with an icon and a word each ("Thành công", "Lỗi"). */
export function SyncProgressBlock({ job }: SyncProgressBlockProps) {
  const running = job.status === 'running';
  const counts = `${formatInt(job.processed)} / ${formatInt(job.total)} bản ghi`;
  const detail = running ? `${counts} · còn ~${job.remainingMinutes} phút` : counts;

  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <View
          accessibilityRole="progressbar"
          accessibilityLabel="Tiến độ đồng bộ"
          accessibilityValue={{ min: 0, max: 100, now: job.percent }}
          style={styles.ring}
        />
        <View style={styles.headText}>
          <ThemedText accessibilityLiveRegion="polite" style={styles.title}>
            {titleOf(job)}
          </ThemedText>
          <ThemedText themeColor="inkSecondary" style={styles.detail}>
            {detail}
          </ThemedText>
        </View>
      </View>
      <Bar label="Thành công" value={job.success} share={(job.success * 100) / job.total} color={Colors.success} icon="CheckCircleFilled" />
      <Bar label="Lỗi" value={job.failed} share={(job.failed * 100) / job.total} color={Colors.error} icon="CloseCircleFilled" />
    </View>
  );
}

const styles = StyleSheet.create({
  // Design: white card, radius 16, 1 px border, padding 14, gap 12.
  card: {
    gap: 12,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  // Design: a 56 px ring, 5 px, purple on top.
  ring: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 5,
    borderColor: Colors.primarySoft,
    borderTopColor: Colors.primary,
  },
  headText: {
    flex: 1,
  },
  title: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  detail: {
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 400,
    fontVariant: ['tabular-nums'],
  },
  bar: {
    gap: 6,
  },
  barHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  barLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  barText: {
    fontSize: 13,
    lineHeight: 20,
  },
  barValue: {
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 600,
    fontVariant: ['tabular-nums'],
  },
  track: {
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.fillTertiary,
  },
  fill: {
    height: 8,
    borderRadius: 4,
  },
});
