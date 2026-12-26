import { Pressable, StyleSheet, View } from 'react-native';

import type { RequestLog } from '@/admin/api/backend/request-logs';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors, Radius } from '@/shared/constants/theme';

type TagPalette = { background: string; border: string; text: string };

// The same Ant Design preset tags as the audit rows (audit-event-row.tsx): one hue per method.
const METHOD_TAG: Record<string, TagPalette> = {
  GET: { background: Colors.tagCyanBg, border: Colors.tagCyanBorder, text: Colors.tagCyanText },
  POST: { background: Colors.successSoft, border: Colors.tagSuccessBorder, text: Colors.success },
  PUT: { background: Colors.tagGoldBg, border: Colors.tagGoldBorder, text: Colors.tagGoldText },
  PATCH: { background: Colors.tagGoldBg, border: Colors.tagGoldBorder, text: Colors.tagGoldText },
  DELETE: { background: Colors.errorSoft, border: Colors.tagRedBorder, text: Colors.error },
};
const OTHER_TAG: TagPalette = { background: Colors.tagProcessingBg, border: Colors.tagProcessingBorder, text: Colors.info };

/** The coloured method of a request ("GET", "PUT"...). The word carries the meaning, the colour only helps. */
export function RequestMethodTag({ method }: { method: string }) {
  const palette = METHOD_TAG[method] ?? OTHER_TAG;
  return (
    <View style={[styles.tag, { backgroundColor: palette.background, borderColor: palette.border }]}>
      <ThemedText style={[styles.tagText, { color: palette.text }]}>{method || '—'}</ThemedText>
    </View>
  );
}

/** 2xx/3xx success, 4xx client error, 5xx server error. */
export function statusColor(status: number | null): string {
  if (status === null) return Colors.inkTertiary;
  if (status >= 500) return Colors.error;
  if (status >= 400) return Colors.warning;
  return Colors.success;
}

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

/** "09:40" in local time, or '' for a missing or unreadable time. */
export function logTime(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? '' : `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** "18/10/2026 09:40:12" in local time, or ''. */
export function logMoment(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? ''
    : `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

/** Who sent it: "Người dùng 12 · DOCTOR", or "Chưa đăng nhập". */
export function logActor(log: RequestLog): string {
  if (!log.userId) return 'Chưa đăng nhập';
  return [`Người dùng ${log.userId}`, log.role].filter(Boolean).join(' · ');
}

type RequestLogRowProps = {
  log: RequestLog;
  onPress: () => void;
};

/** A row of "Nhật ký hệ thống" from the backend: time, method and status, then the path and who sent it. */
export function RequestLogRow({ log, onPress }: RequestLogRowProps) {
  const time = logTime(log.timestamp);
  const status = log.status === null ? '—' : String(log.status);
  const duration = log.durationMs === null ? '' : `${log.durationMs} ms`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${time}, ${log.method} ${log.path}, mã ${status}, ${logActor(log)}`}
      onPress={onPress}
      style={styles.row}>
      <ThemedText themeColor="inkTertiary" style={styles.time}>
        {time}
      </ThemedText>
      <View style={styles.body}>
        <View style={styles.head}>
          <RequestMethodTag method={log.method} />
          <ThemedText style={[styles.status, { color: statusColor(log.status) }]}>{status}</ThemedText>
          <ThemedText numberOfLines={1} style={styles.path}>
            {log.path}
          </ThemedText>
        </View>
        <ThemedText numberOfLines={1} themeColor="inkSecondary" style={styles.meta}>
          {[logActor(log), duration].filter(Boolean).join(' · ')}
        </ThemedText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSecondary,
  },
  time: {
    width: 40,
    paddingTop: 3,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 400,
    fontVariant: ['tabular-nums'],
  },
  body: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  status: {
    fontSize: 13,
    lineHeight: 22,
    fontWeight: 700,
    fontVariant: ['tabular-nums'],
  },
  path: {
    flexShrink: 1,
    fontSize: 14,
    lineHeight: 22,
    fontWeight: 600,
  },
  meta: {
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 400,
  },
  tag: {
    height: 22,
    paddingHorizontal: 7,
    borderRadius: Radius.tag,
    borderWidth: 1,
    justifyContent: 'center',
  },
  tagText: {
    fontSize: 12,
    lineHeight: 20,
    fontWeight: 400,
  },
});
