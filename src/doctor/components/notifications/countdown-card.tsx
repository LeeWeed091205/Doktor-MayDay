import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

type CountdownCardProps = {
  /** Seconds left when the screen opened (design: 08:12 = 492). */
  initialSeconds: number;
  /** The whole window: the progress bar shows `remaining / total`. */
  totalSeconds: number;
  /** The clock stops (and keeps its value) once the alert is acknowledged. */
  running: boolean;
};

function format(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  return `${String(minutes).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}

/**
 * "Cần xác nhận trong 08:12" card of BS-51 with its progress bar. Counts down every second from `initialSeconds` and
 * holds at 00:00 (checkpoint decision `hold`, 2026-12-08). The timer is cleared when the screen goes away.
 */
export function CountdownCard({ initialSeconds, totalSeconds, running }: CountdownCardProps) {
  const [remaining, setRemaining] = useState(initialSeconds);

  useEffect(() => {
    if (!running) {
      return;
    }
    // Derived from the clock, not from counting ticks: a throttled timer must not make the countdown lag.
    const startedAt = Date.now();
    const startFrom = remaining;
    const timer = setInterval(() => {
      const next = Math.max(0, startFrom - Math.floor((Date.now() - startedAt) / 1000));
      setRemaining(next);
      if (next === 0) {
        clearInterval(timer);
      }
    }, 1000);
    return () => clearInterval(timer);
    // `remaining` is read once when the clock (re)starts; re-running on every tick would reset the start time.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running]);

  const share = totalSeconds > 0 ? Math.min(1, remaining / totalSeconds) : 0;

  return (
    <View accessible accessibilityRole="timer" accessibilityLabel={`Cần xác nhận trong ${format(remaining)}`} style={styles.card}>
      <View style={styles.tile}>
        <AntIcon name="FieldTimeOutlined" size={22} color={Colors.error} />
      </View>
      <View style={styles.body}>
        <View style={styles.row}>
          <ThemedText style={styles.label}>Cần xác nhận trong</ThemedText>
          <ThemedText style={styles.time}>{format(remaining)}</ThemedText>
        </View>
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${Math.round(share * 100)}%` }]} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.errorBorder,
    backgroundColor: Colors.background,
    // Design: 0 6px 14px -10px rgba(245,34,45,.18), 0 1px 3px -1px rgba(20,20,60,.05). Android only approximates it.
    shadowColor: Colors.error,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 6,
    elevation: 2,
  },
  tile: {
    width: 34,
    height: 34,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: Colors.errorBorder,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.errorSoft,
  },
  body: {
    flex: 1,
    gap: 6,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  label: {
    fontSize: 14,
    lineHeight: 22,
  },
  time: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: 600,
    color: Colors.error,
  },
  track: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
    backgroundColor: Colors.fillSecondary,
  },
  fill: {
    height: '100%',
    borderRadius: 3,
    backgroundColor: Colors.error,
  },
});
