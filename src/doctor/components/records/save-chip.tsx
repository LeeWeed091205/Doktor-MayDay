import { Pressable, StyleSheet, View } from 'react-native';

import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

export type SaveStatus = 'saved' | 'saving' | 'error';

type SaveChipProps = {
  status: SaveStatus;
  /** ISO 8601 date-time of the last save, shown as "Đã lưu hh:mm". */
  savedAt?: string;
  /** Called when the doctor taps the error chip ("Lỗi lưu · Thử lại"). */
  onRetry?: () => void;
};

function clock(iso: string | undefined): string {
  const date = iso ? new Date(iso) : undefined;
  if (!date || Number.isNaN(date.getTime())) {
    return '';
  }
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

/** Save status of a record screen: "Đã lưu 09:41", "Đang lưu…" or "Lỗi lưu · Thử lại" (a button). */
export function SaveChip({ status, savedAt, onRetry }: SaveChipProps) {
  const time = clock(savedAt);
  const look = {
    saved: {
      icon: 'CheckCircleFilled' as const,
      label: time ? `Đã lưu ${time}` : 'Đã lưu',
      color: Colors.success,
      background: Colors.successSoft,
    },
    saving: { icon: 'SyncOutlined' as const, label: 'Đang lưu…', color: Colors.primaryActive, background: Colors.primarySoft },
    error: { icon: 'CloseCircleFilled' as const, label: 'Lỗi lưu · Thử lại', color: Colors.error, background: Colors.errorFieldSoft },
  }[status];

  return (
    <Pressable
      accessibilityRole={status === 'error' ? 'button' : 'text'}
      accessibilityLabel={look.label}
      accessibilityLiveRegion="polite"
      disabled={status !== 'error' || !onRetry}
      hitSlop={8}
      onPress={onRetry}
      style={[styles.chip, { backgroundColor: look.background }]}>
      <AntIcon name={look.icon} size={12} color={look.color} />
      <ThemedText style={[styles.label, { color: look.color }]}>{look.label}</ThemedText>
    </Pressable>
  );
}

/** "Chỉ đọc" chip of a completed record (BS-43): lock icon on a light grey fill. */
export function ReadOnlyChip() {
  return (
    <View accessible accessibilityLabel="Chỉ đọc" style={[styles.chip, { backgroundColor: Colors.fillTertiary }]}>
      <AntIcon name="LockOutlined" size={12} color={Colors.inkSecondary} />
      <ThemedText style={[styles.label, { color: Colors.inkSecondary }]}>Chỉ đọc</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 12,
  },
  label: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 600,
  },
});
