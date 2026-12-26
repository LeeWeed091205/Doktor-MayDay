import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';

import {
  clearRequestLogs,
  DEFAULT_REQUEST_LOG_FILTER,
  getRequestLogStats,
  listRequestLogs,
  REQUEST_LOG_METHODS,
  type RequestLog,
  type RequestLogFilter,
  type RequestLogStats,
} from '@/admin/api/backend/request-logs';
import { SystemLogIllustration } from '@/admin/components/illustrations/system-log';
import { RequestLogRow } from '@/admin/components/request-log-row';
import { AdminScreenHeader } from '@/admin/components/screen-header';
import { AdminResourceView } from '@/admin/components/states';
import { useAdminResource } from '@/admin/logic/use-admin-resource';
import { ApiError } from '@/shared/api/client';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { showAlert } from '@/shared/components/ui/dialog';
import { FilterChip } from '@/shared/components/ui/filter-chip';
import { Colors, FontFamily, Radius } from '@/shared/constants/theme';

const SEARCH_DELAY_MS = 300;

function Stat({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <View accessible accessibilityLabel={`${label}: ${value}`} style={styles.stat}>
      <ThemedText style={[styles.statValue, color ? { color } : null]}>{value}</ThemedText>
      <ThemedText themeColor="inkTertiary" style={styles.statLabel}>
        {label}
      </ThemedText>
    </View>
  );
}

/** Totals over every log the backend keeps. A failed load just leaves the card out: the list says what went wrong. */
function StatsCard({ stats }: { stats: RequestLogStats }) {
  const worst = stats.topFailingPaths[0];
  return (
    <View style={styles.statsCard}>
      <View style={styles.stats}>
        <Stat label="Request" value={String(stats.total)} />
        <Stat label="Thành công" value={String(stats.success)} color={Colors.success} />
        <Stat label="Lỗi 4xx" value={String(stats.clientErrors)} color={Colors.warning} />
        <Stat label="Lỗi 5xx" value={String(stats.serverErrors)} color={Colors.error} />
      </View>
      <ThemedText themeColor="inkSecondary" style={styles.statsNote}>
        Trung bình {stats.averageDurationMs} ms mỗi request
        {worst ? ` · lỗi nhiều nhất: ${worst.path} (${worst.count})` : ''}
      </ThemedText>
    </View>
  );
}

/** The logs for one filter. It is mounted with `key` = the filter, so a new filter loads again from page 1. */
function LogList({ filter }: { filter: RequestLogFilter }) {
  const router = useRouter();
  const load = useCallback(() => listRequestLogs(filter, 1), [filter]);
  const resource = useAdminResource(load);
  // Pages after the first, added by "Tải thêm".
  const [more, setMore] = useState<{ items: RequestLog[]; page: number; hasMore: boolean } | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreError, setMoreError] = useState<string>();

  async function loadMore(nextPage: number) {
    setLoadingMore(true);
    setMoreError(undefined);
    try {
      const next = await listRequestLogs(filter, nextPage);
      setMore((prev) => ({ items: [...(prev?.items ?? []), ...next.items], page: next.page, hasMore: next.hasMore }));
    } catch (error) {
      setMoreError(error instanceof ApiError ? error.message : 'Không tải thêm được. Thử lại.');
    } finally {
      setLoadingMore(false);
    }
  }

  return (
    <AdminResourceView
      resource={resource}
      isEmpty={(data) => data.items.length === 0}
      emptyTitle="Không có request phù hợp"
      errorTitle="Không tải được nhật ký">
      {(first) => {
        const items = [...first.items, ...(more?.items ?? [])];
        const hasMore = more ? more.hasMore : first.hasMore;
        const page = more ? more.page : first.page;
        return (
          <View>
            <ThemedText themeColor="inkTertiary" style={styles.count}>
              {first.total} request
            </ThemedText>
            {items.map((log) => (
              <RequestLogRow
                key={log.id}
                log={log}
                onPress={() => router.push({ pathname: '/admin/logs/event/[id]', params: { id: log.id } })}
              />
            ))}
            {moreError ? (
              <ThemedText themeColor="error" style={styles.moreError}>
                {moreError}
              </ThemedText>
            ) : null}
            {hasMore ? (
              <View style={styles.more}>
                <Button
                  label={loadingMore ? 'Đang tải…' : 'Tải thêm'}
                  variant="secondary"
                  shape="pill"
                  disabled={loadingMore}
                  onPress={() => void loadMore(page + 1)}
                />
              </View>
            ) : null}
          </View>
        );
      }}
    </AdminResourceView>
  );
}

/**
 * "Nhật ký hệ thống" when the app talks to the backend: the requests it answered, kept in Redis for a short while
 * (`/admin/request-logs`). The frame of AD-50 stays (header, search, chips, rows); the backend has no audit log, so the rows
 * are requests (method, path, status), not actions, and the audit filter screen, PII access and export stay mock only.
 */
export function RequestLogsScreen() {
  const router = useRouter();
  const [filter, setFilter] = useState<RequestLogFilter>(DEFAULT_REQUEST_LOG_FILTER);
  const [text, setText] = useState('');
  // Bumped after "Xoá toàn bộ", so the list and the totals load again.
  const [round, setRound] = useState(0);
  const [clearing, setClearing] = useState(false);

  // The box keeps what the admin types; the filter gets it after a short pause so the list does not reload per key.
  useEffect(() => {
    const timer = setTimeout(() => setFilter((prev) => (prev.path === text ? prev : { ...prev, path: text })), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [text]);

  const [stats, setStats] = useState<RequestLogStats>();
  useEffect(() => {
    let active = true;
    getRequestLogStats()
      .then((found) => active && setStats(found))
      .catch(() => active && setStats(undefined));
    return () => {
      active = false;
    };
  }, [round]);

  function confirmClear() {
    showAlert('Xoá toàn bộ nhật ký?', 'Mọi request máy chủ đang giữ sẽ bị xoá, không khôi phục được.', [
      { text: 'Huỷ', style: 'cancel' },
      {
        text: 'Xoá',
        style: 'destructive',
        onPress: () => {
          setClearing(true);
          clearRequestLogs()
            .then(() => setRound((value) => value + 1))
            .catch((error: unknown) =>
              showAlert('Không xoá được nhật ký', error instanceof ApiError ? error.message : 'Thử lại sau.'),
            )
            .finally(() => setClearing(false));
        },
      },
    ]);
  }

  return (
    <AuthBackground>
      <AdminScreenHeader
        title="Nhật ký hệ thống"
        subtitle="Request gửi tới máy chủ · lưu ngắn hạn"
        illustration={<SystemLogIllustration size={66} />}
        onBack={() => router.back()}
      />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        {stats ? <StatsCard stats={stats} /> : null}

        <View style={styles.search}>
          <AntIcon name="SearchOutlined" size={16} color={Colors.inkTertiary} />
          <TextInput
            accessibilityLabel="Tìm theo đường dẫn"
            placeholder="Tìm theo đường dẫn, ví dụ medical-records"
            placeholderTextColor={Colors.inkTertiary}
            value={text}
            onChangeText={setText}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            style={styles.searchInput}
          />
        </View>

        <View style={styles.chips}>
          <FilterChip
            label="Chỉ lỗi"
            selected={filter.errorsOnly}
            onPress={() => setFilter((prev) => ({ ...prev, errorsOnly: !prev.errorsOnly }))}
          />
          {REQUEST_LOG_METHODS.map((method) => (
            <FilterChip
              key={method}
              label={method}
              selected={filter.method === method}
              onPress={() => setFilter((prev) => ({ ...prev, method: prev.method === method ? undefined : method }))}
            />
          ))}
        </View>

        <LogList key={`${JSON.stringify(filter)}#${round}`} filter={filter} />

        <View style={styles.clear}>
          <Button label="Xoá toàn bộ nhật ký" variant="destructive" shape="pill" disabled={clearing} onPress={confirmClear} />
        </View>
      </ScrollView>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 12,
    paddingTop: 4,
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  statsCard: {
    gap: 8,
    padding: 14,
    borderRadius: Radius.card,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
  },
  stats: {
    flexDirection: 'row',
    gap: 8,
  },
  stat: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  statValue: {
    fontSize: 18,
    lineHeight: 26,
    fontWeight: 700,
    fontVariant: ['tabular-nums'],
  },
  statLabel: {
    fontSize: 12,
    lineHeight: 18,
  },
  statsNote: {
    fontSize: 12,
    lineHeight: 18,
  },
  search: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.fillQuaternary,
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 0,
    color: Colors.text,
    fontFamily: FontFamily.body,
    fontSize: 15,
    fontWeight: 400,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  count: {
    fontSize: 12,
    lineHeight: 18,
  },
  more: {
    alignItems: 'center',
    paddingTop: 12,
  },
  moreError: {
    paddingTop: 8,
    fontSize: 13,
    lineHeight: 20,
  },
  clear: {
    alignItems: 'center',
    paddingTop: 8,
  },
});
