import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MedicalRecordListScreen } from '@/doctor/pages/medical-record/list';
import { ApiError, getApiBaseUrl } from '@/shared/api/client';
import { getWorklist, WorklistApiError, type WorklistItem } from '@/doctor/api/worklist';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { ThemedText } from '@/shared/components/themed-text';
import { searchKey } from '@/doctor/components/worklist/format';
import { RecordCard } from '@/doctor/components/worklist/record-card';
import { WorklistEmpty } from '@/doctor/components/worklist/worklist-empty';
import { WorklistFilter, type WorklistFilterValue } from '@/doctor/components/worklist/worklist-filter';
import { CompactHeader, WorklistHeader, WorklistSearch } from '@/doctor/components/worklist/worklist-header';
import { WorklistLoadError } from '@/doctor/components/worklist/worklist-load-error';
import { WorklistSummary } from '@/doctor/components/worklist/worklist-summary';
import { Colors } from '@/shared/constants/theme';

// There is no profile or notification data yet (later phases): the greeting and the bell use the design's sample values.
const DOCTOR_NAME = 'BS. Nguyễn Văn An';
const DOCTOR_INITIALS = 'AN';
const BELL_BADGE = 3;

type LoadState =
  | { kind: 'loading' }
  | { kind: 'ready'; items: WorklistItem[]; now: Date }
  | { kind: 'error'; error: unknown };

/**
 * Home tab of the doctor app. With the backend it is the list of medical records (D1, decision 3.0 of
 * docs/tasks/3-bac-si-ho-so.md); without it, the mock worklist below.
 */
export default function HomeTab() {
  return getApiBaseUrl() ? <MedicalRecordListScreen /> : <TasksScreen />;
}

/** Mock worklist: BS-10 and its empty and load-error states (BS-10b). */
function TasksScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [state, setState] = useState<LoadState>({ kind: 'loading' });
  const [filter, setFilter] = useState<WorklistFilterValue>('all');
  const [query, setQuery] = useState('');

  const load = useCallback(() => {
    let active = true;
    getWorklist()
      .then((result) => active && setState({ kind: 'ready', items: result.items, now: new Date() }))
      .catch((error: unknown) => active && setState({ kind: 'error', error }));
    return () => {
      active = false;
    };
  }, []);

  // Loads on every focus, so a record accepted on a later screen shows up when the doctor comes back.
  useFocusEffect(load);

  function handleRetry() {
    setState({ kind: 'loading' });
    load();
  }

  const contentStyle = [styles.content, { paddingTop: insets.top + 8 }];

  if (state.kind === 'loading') {
    return (
      <AuthBackground>
        <View style={styles.centered}>
          <ActivityIndicator color={Colors.primary} size="large" accessibilityLabel="Đang tải danh sách hồ sơ" />
        </View>
      </AuthBackground>
    );
  }

  if (state.kind === 'error') {
    const status = state.error instanceof ApiError ? state.error.status : undefined;
    const details = state.error instanceof WorklistApiError ? state.error : undefined;
    return (
      <AuthBackground>
        <ScrollView contentContainerStyle={contentStyle}>
          <CompactHeader title="Hồ sơ của tôi" />
          <WorklistLoadError status={status} traceId={details?.traceId} syncedAt={details?.syncedAt} onRetry={handleRetry} />
        </ScrollView>
      </AuthBackground>
    );
  }

  const { items, now } = state;
  const pending = items.filter((item) => item.status === 'pending').length;
  const inProgress = items.filter((item) => item.status === 'in_progress').length;

  if (items.length === 0) {
    return (
      <AuthBackground>
        <ScrollView contentContainerStyle={contentStyle}>
          <CompactHeader title="Hồ sơ của tôi" />
          {/* The design fixes the filter on "Chờ nhận" in this state. */}
          <WorklistFilter value="pending" counts={{ all: 0, pending: 0, in_progress: 0 }} />
          <WorklistEmpty onFindPatient={() => router.push('/patients')} />
        </ScrollView>
      </AuthBackground>
    );
  }

  const needle = searchKey(query.trim());
  const visible = items.filter(
    (item) =>
      (filter === 'all' || item.status === filter) &&
      (needle === '' || searchKey(`${item.patientName} ${item.recordId}`).includes(needle)),
  );

  const header = (
    <View style={styles.header}>
      <WorklistHeader now={now} doctorName={DOCTOR_NAME} doctorInitials={DOCTOR_INITIALS} bellBadge={BELL_BADGE} />
      <WorklistSearch value={query} onChangeText={setQuery} />
      <WorklistSummary now={now} pending={pending} inProgress={inProgress} />
      <View style={styles.listHead}>
        <View style={styles.titleRow}>
          <ThemedText accessibilityRole="header" style={styles.title}>
            Hồ sơ của tôi
          </ThemedText>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Xem tất cả hồ sơ"
            hitSlop={8}
            onPress={() => {
              setFilter('all');
              setQuery('');
            }}
            style={styles.seeAll}>
            <ThemedText themeColor="primary" style={styles.seeAllText}>
              Xem tất cả
            </ThemedText>
          </Pressable>
        </View>
        <WorklistFilter value={filter} counts={{ all: items.length, pending, in_progress: inProgress }} onChange={setFilter} />
      </View>
    </View>
  );

  return (
    <AuthBackground>
      <FlatList
        data={visible}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <RecordCard
            item={item}
            now={now}
            onPress={() =>
              // A record in progress opens its overview (BS-31); a pending one still opens the detail (BS-11).
              item.status === 'in_progress'
                ? router.push({ pathname: '/record/[id]', params: { id: item.recordId } })
                : router.push({ pathname: '/worklist/[id]', params: { id: item.id } })
            }
          />
        )}
        ItemSeparatorComponent={Separator}
        ListHeaderComponent={header}
        // Copy drafted by the agent: the design has no "no match" state. Needs designer sign-off.
        ListEmptyComponent={
          <ThemedText themeColor="inkSecondary" style={styles.noMatch}>
            Không có hồ sơ phù hợp.
          </ThemedText>
        }
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={contentStyle}
      />
    </AuthBackground>
  );
}

function Separator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  content: {
    gap: 20,
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: {
    gap: 20,
    marginBottom: 12,
  },
  listHead: {
    gap: 12,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: 600,
  },
  seeAll: {
    minHeight: 44,
    justifyContent: 'center',
  },
  seeAllText: {
    fontSize: 14,
    lineHeight: 22,
    fontWeight: 600,
  },
  separator: {
    height: 12,
  },
  noMatch: {
    paddingVertical: 24,
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
  },
});
