import { useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { describeFilter, useAuditFilter } from '@/admin/logic/audit-filter';
import { useAdminResource } from '@/admin/logic/use-admin-resource';
import { listAuditEvents, type AuditFilter } from '@/admin/api/audit';
import { getCurrentSession } from '@/shared/auth/session';
import { AuditEventRow } from '@/admin/components/audit-event-row';
import { SystemLogIllustration } from '@/admin/components/illustrations/system-log';
import { RemovableChip } from '@/admin/components/removable-chip';
import { AdminScreenHeader } from '@/admin/components/screen-header';
import { AdminResourceView } from '@/admin/components/states';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors, FontFamily } from '@/shared/constants/theme';
import { mockOnlyScreen } from '@/admin/logic/mock-only';
import { RequestLogsScreen } from '@/admin/pages/app/logs/request-logs-screen';
import { getApiBaseUrl } from '@/shared/api/client';

// ASSUMPTION: the name of the SPEC example, used when the session carries none (as AD-10 does).
const FALLBACK_ADMIN_NAME = 'Trần Thu Hà';

// Design note under the phone, not shown in the app: "Giờ hiển thị theo giờ địa phương; dữ liệu lưu ISO 8601 UTC."

const SEARCH_DELAY_MS = 300;

/** The events for one filter. It is mounted with `key` = the filter, so a new filter loads again from the start. */
function AuditList({ filter }: { filter: AuditFilter }) {
  const router = useRouter();
  const load = useCallback(() => listAuditEvents(filter), [filter]);
  const resource = useAdminResource(load);

  return (
    // Needs designer sign-off: AD-50 draws no empty or error state; both titles are the agent's wording.
    <AdminResourceView
      resource={resource}
      isEmpty={(data) => data.items.length === 0}
      emptyTitle="Không có sự kiện phù hợp"
      errorTitle="Không tải được nhật ký">
      {(data) => (
        <View>
          {data.items.map((event) => (
            <AuditEventRow
              key={event.id}
              event={event}
              onPress={() => router.push({ pathname: '/admin/logs/event/[id]', params: { id: event.id } })}
            />
          ))}
        </View>
      )}
    </AdminResourceView>
  );
}

/** AD-50 "Nhật ký hệ thống": who did what, when and to what, narrowed by the shared filter. */
function AdminLogsScreen() {
  const router = useRouter();
  const { filter, setFilter } = useAuditFilter();
  const description = describeFilter(filter);
  const adminName = getCurrentSession()?.adminName ?? FALLBACK_ADMIN_NAME;

  // The box keeps what the admin types; the filter gets it after a short pause so the list does not reload per key.
  const [text, setText] = useState(filter.query);
  const filterRef = useRef(filter);
  useEffect(() => {
    filterRef.current = filter;
  });
  useEffect(() => {
    if (text === filterRef.current.query) {
      return;
    }
    const timer = setTimeout(() => setFilter({ ...filterRef.current, query: text }), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [text, setFilter]);

  // One chip per group that narrows the list. ASSUMPTION: the range cannot be "off", so taking its chip off goes back to
  // "Hôm nay" (a no-op when it already is), the range the design starts with.
  const chips: { key: string; label: string; remove: () => void }[] = [
    { key: 'range', label: description.range, remove: () => setFilter({ ...filter, range: 'today' }) },
  ];
  if (filter.actions.length > 0) {
    chips.push({ key: 'actions', label: description.actions, remove: () => setFilter({ ...filter, actions: [] }) });
  }
  if (filter.roles.length > 0) {
    chips.push({ key: 'roles', label: description.roles, remove: () => setFilter({ ...filter, roles: [] }) });
  }
  if (filter.resource !== 'Tất cả') {
    chips.push({ key: 'resource', label: filter.resource, remove: () => setFilter({ ...filter, resource: 'Tất cả' }) });
  }

  return (
    <AuthBackground>
      <AdminScreenHeader
        title="Nhật ký hệ thống"
        subtitle="Lưu tối thiểu 5 năm"
        illustration={<SystemLogIllustration size={66} />}
        onBack={() => router.back()}
      />
      <View accessible style={styles.session}>
        <View style={styles.sessionDot} />
        <ThemedText numberOfLines={1} themeColor="inkSecondary" style={styles.sessionText}>
          {`${adminName} · Quản trị hệ thống · từ 08:02`}
        </ThemedText>
        <ThemedText themeColor="primary" style={styles.sessionTag}>
          2FA
        </ThemedText>
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <View style={styles.searchRow}>
          <View style={styles.search}>
            <AntIcon name="SearchOutlined" size={16} color={Colors.inkTertiary} />
            <TextInput
              accessibilityLabel="Tìm người dùng, tài nguyên"
              placeholder="Tìm người dùng, tài nguyên"
              placeholderTextColor={Colors.inkTertiary}
              value={text}
              onChangeText={setText}
              returnKeyType="search"
              style={styles.searchInput}
            />
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Bộ lọc, ${description.groupCount} nhóm đang lọc`}
            onPress={() => router.push('/admin/logs/filter')}
            style={styles.filterButton}>
            <AntIcon name="FilterOutlined" size={18} color={Colors.primary} />
            <View style={styles.badge}>
              <ThemedText themeColor="onPrimary" style={styles.badgeText}>
                {description.groupCount}
              </ThemedText>
            </View>
          </Pressable>
        </View>

        <View style={styles.chips}>
          {chips.map((chip) => (
            <RemovableChip key={chip.key} label={chip.label} onRemove={chip.remove} />
          ))}
        </View>

        {/* ASSUMPTION [Inference]: the design draws no entry to AD-52 and AD-54, so both are links under the filter. */}
        <View style={styles.links}>
          <Pressable accessibilityRole="button" accessibilityLabel="Truy cập PII" onPress={() => router.push('/admin/logs/pii')} style={styles.link}>
            <ThemedText themeColor="primary" style={styles.linkText}>
              Truy cập PII
            </ThemedText>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Xuất theo bộ lọc"
            onPress={() => router.push('/admin/logs/export')}
            style={styles.link}>
            <ThemedText themeColor="primary" style={styles.linkText}>
              Xuất theo bộ lọc
            </ThemedText>
          </Pressable>
        </View>

        <AuditList key={JSON.stringify(filter)} filter={filter} />
      </ScrollView>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  // Design: margin 0 16 4, padding 6 12, radius 10, 2% fill, gap 8, 12 px text.
  session: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    marginBottom: 4,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: Colors.fillQuaternary,
  },
  sessionDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.chartGreen,
  },
  sessionText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 400,
  },
  sessionTag: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 600,
  },
  // Design: padding 4 24 12, gap 12.
  content: {
    gap: 12,
    paddingTop: 4,
    paddingHorizontal: 24,
    paddingBottom: 12,
  },
  searchRow: {
    flexDirection: 'row',
    gap: 10,
  },
  search: {
    flex: 1,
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
  filterButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: Colors.primarySoft,
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 5,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 9,
    borderWidth: 2,
    borderColor: Colors.background,
    backgroundColor: Colors.accent,
  },
  badgeText: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: 600,
    fontVariant: ['tabular-nums'],
  },
  // The design keeps its three chips on one line; wrapping keeps all of them reachable on a narrow screen.
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  links: {
    flexDirection: 'row',
    gap: 20,
  },
  link: {
    minHeight: 44,
    justifyContent: 'center',
  },
  linkText: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 600,
  },
});

const MockLogsScreen = mockOnlyScreen(AdminLogsScreen, 'Nhật ký hệ thống');

/** With the backend: its request logs. Without it: the audit mock of AD-50. `getApiBaseUrl()` does not change while the app runs. */
export default function AdminLogsRoute() {
  return getApiBaseUrl() ? <RequestLogsScreen /> : <MockLogsScreen />;
}
