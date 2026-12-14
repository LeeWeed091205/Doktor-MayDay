import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useRef, useState, type ReactElement } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  listMedicalRecords,
  recordCode,
  RECORD_STATUSES,
  RECORD_STATUS_LABEL,
  RECORD_TYPES,
  RECORD_TYPE_LABEL,
  type MedicalRecordFilter,
  type MedicalRecordSummary,
} from '@/doctor/api/medical-records';
import { LoadError } from '@/doctor/components/medical-record/load-error';
import { RecordStatusTag, RecordTypeTag } from '@/doctor/components/medical-record/record-tags';
import { NotFoundState } from '@/doctor/components/patients/not-found-state';
import { initials, searchKey } from '@/doctor/components/worklist/format';
import { RecordCard } from '@/doctor/components/worklist/record-card';
import { WorklistHeader, WorklistSearch } from '@/doctor/components/worklist/worklist-header';
import { WorklistSummary } from '@/doctor/components/worklist/worklist-summary';
import { Routes } from '@/routes';
import { getCurrentSession } from '@/shared/auth/session';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { FilterChip } from '@/shared/components/ui/filter-chip';
import { Colors } from '@/shared/constants/theme';

type ListState =
  | { kind: 'loading' }
  | { kind: 'error'; error: unknown }
  | {
      kind: 'ready';
      items: MedicalRecordSummary[];
      /** Last page loaded, counted from 1. */
      page: number;
      hasMore: boolean;
      total?: number;
      loadingMore: boolean;
      /** The next page failed: the footer offers a retry instead of loading it again on every scroll. */
      moreFailed: boolean;
    };

/** Appends a page, dropping records already shown: a record created meanwhile shifts the pages by one. */
function appendPage(items: MedicalRecordSummary[], next: MedicalRecordSummary[]): MedicalRecordSummary[] {
  const seen = new Set(items.map((item) => item.id));
  return [...items, ...next.filter((item) => !seen.has(item.id))];
}

/**
 * D1, home tab of the doctor app when EXPO_PUBLIC_API_URL is set: every medical record, filtered by type and status,
 * one page at a time. Pull to reload; scroll to the end for the next page.
 *
 * The backend has no search by name (only `patient_id`), so the search field filters the records already loaded.
 */
export function MedicalRecordListScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [filter, setFilter] = useState<MedicalRecordFilter>({});
  const [query, setQuery] = useState('');
  const [state, setState] = useState<ListState>({ kind: 'loading' });
  const [refreshing, setRefreshing] = useState(false);
  // Every first-page load gets a new number; an answer that is not of the latest load (older filter) is dropped.
  const generation = useRef(0);

  const loadFirstPage = useCallback(
    (refresh: boolean) => {
      const current = ++generation.current;
      if (refresh) {
        setRefreshing(true);
      }
      listMedicalRecords(filter, 1)
        .then((page) => {
          if (current === generation.current) {
            setState({
              kind: 'ready',
              items: page.items,
              page: 1,
              hasMore: page.hasMore,
              total: page.total,
              loadingMore: false,
              moreFailed: false,
            });
          }
        })
        .catch((error: unknown) => {
          if (current === generation.current) setState({ kind: 'error', error });
        })
        .finally(() => {
          if (current === generation.current) setRefreshing(false);
        });
    },
    [filter],
  );

  // Reloads on every focus, so a record created or changed on another screen shows up on the way back.
  useFocusEffect(useCallback(() => loadFirstPage(false), [loadFirstPage]));

  // The summary card counts the records to handle, whatever the filter of the list below. The backend has no count call: the
  // total of a first page filtered by status is that count. A failed call just leaves the card out.
  const [counts, setCounts] = useState<{ pending: number; inProgress: number }>();
  useFocusEffect(
    useCallback(() => {
      let active = true;
      Promise.all([listMedicalRecords({ status: 'pending' }, 1), listMedicalRecords({ status: 'in_progress' }, 1)])
        .then(([pending, inProgress]) => {
          if (active) {
            setCounts({
              pending: pending.total ?? pending.items.length,
              inProgress: inProgress.total ?? inProgress.items.length,
            });
          }
        })
        .catch(() => undefined);
      return () => {
        active = false;
      };
    }, []),
  );

  function changeFilter(next: MedicalRecordFilter) {
    setState({ kind: 'loading' });
    setFilter(next);
  }

  function retry() {
    setState({ kind: 'loading' });
    loadFirstPage(false);
  }

  /** Loads the next page. After a failure only the footer's retry (`retrying`) asks again, not every scroll. */
  function loadMore(retrying = false) {
    if (state.kind !== 'ready' || !state.hasMore || state.loadingMore || (state.moreFailed && !retrying)) {
      return;
    }
    const current = generation.current;
    const next = state.page + 1;
    setState({ ...state, loadingMore: true, moreFailed: false });
    listMedicalRecords(filter, next)
      .then((page) => {
        if (current !== generation.current) return;
        setState((prev) =>
          prev.kind === 'ready'
            ? {
                ...prev,
                items: appendPage(prev.items, page.items),
                page: next,
                hasMore: page.hasMore,
                total: page.total ?? prev.total,
                loadingMore: false,
              }
            : prev,
        );
      })
      .catch(() => {
        if (current !== generation.current) return;
        setState((prev) => (prev.kind === 'ready' ? { ...prev, loadingMore: false, moreFailed: true } : prev));
      });
  }

  const openRecord = (record: MedicalRecordSummary) =>
    router.push(Routes.doctor.medicalRecord(record.id, record.patientName));
  const createRecord = () => router.push(Routes.doctor.newMedicalRecord);

  const doctorName = getCurrentSession()?.doctorName ?? '';
  const filtered = filter.type !== undefined || filter.status !== undefined;

  const header = (
    <View style={styles.header}>
      <WorklistHeader
        now={new Date()}
        doctorName={doctorName ? `BS. ${doctorName}` : 'Bác sĩ'}
        doctorInitials={doctorName ? initials(doctorName) : 'BS'}
      />
      <WorklistSearch value={query} onChangeText={setQuery} />
      {counts ? (
        <WorklistSummary now={new Date()} pending={counts.pending} inProgress={counts.inProgress} pendingLabel="Chờ xử lý" />
      ) : null}
      <View style={styles.titleRow}>
        <View style={styles.titleText}>
          <ThemedText accessibilityRole="header" style={styles.title}>
            Hồ sơ bệnh án
          </ThemedText>
          {state.kind === 'ready' && state.total !== undefined ? (
            <ThemedText themeColor="inkSecondary" style={styles.count}>
              {state.total} hồ sơ
            </ThemedText>
          ) : null}
        </View>
        <View style={styles.createButton}>
          <Button label="+ Hồ sơ mới" shape="pill" onPress={createRecord} />
        </View>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        <FilterChip
          label="Mọi loại"
          selected={filter.type === undefined}
          onPress={() => changeFilter({ ...filter, type: undefined })}
        />
        {RECORD_TYPES.map((type) => (
          <FilterChip
            key={type}
            label={RECORD_TYPE_LABEL[type]}
            selected={filter.type === type}
            onPress={() => changeFilter({ ...filter, type })}
          />
        ))}
      </ScrollView>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        <FilterChip
          label="Mọi trạng thái"
          selected={filter.status === undefined}
          onPress={() => changeFilter({ ...filter, status: undefined })}
        />
        {RECORD_STATUSES.map((status) => (
          <FilterChip
            key={status}
            label={RECORD_STATUS_LABEL[status]}
            selected={filter.status === status}
            onPress={() => changeFilter({ ...filter, status })}
          />
        ))}
      </ScrollView>
    </View>
  );

  const contentStyle = [styles.content, { paddingTop: insets.top + 8 }];

  if (state.kind !== 'ready') {
    return (
      <AuthBackground>
        <ScrollView contentContainerStyle={contentStyle} keyboardShouldPersistTaps="handled">
          {header}
          {state.kind === 'loading' ? (
            <ActivityIndicator color={Colors.primary} size="large" accessibilityLabel="Đang tải danh sách hồ sơ" />
          ) : (
            <LoadError title="Không tải được danh sách hồ sơ" error={state.error} onRetry={retry} />
          )}
        </ScrollView>
      </AuthBackground>
    );
  }

  const needle = searchKey(query.trim());
  const visible = needle
    ? state.items.filter((item) =>
        searchKey(`${item.patientName} ${recordCode(item.id)} ${item.patientId}`).includes(needle),
      )
    : state.items;

  let empty: string;
  if (state.items.length > 0) {
    empty = state.hasMore ? 'Chưa thấy hồ sơ phù hợp trong các hồ sơ đã tải.' : 'Không có hồ sơ phù hợp.';
  } else {
    empty = filtered ? 'Không có hồ sơ nào theo bộ lọc này.' : 'Chưa có hồ sơ bệnh án nào. Bấm "+ Hồ sơ mới" để bắt đầu.';
  }

  let footer: ReactElement | undefined;
  if (state.loadingMore) {
    footer = <ActivityIndicator color={Colors.primary} style={styles.footer} accessibilityLabel="Đang tải thêm" />;
  } else if (state.moreFailed) {
    footer = (
      <View style={styles.footer}>
        <Button label="Không tải được thêm. Thử lại" variant="secondary" shape="pill" onPress={() => loadMore(true)} />
      </View>
    );
  }

  return (
    <AuthBackground>
      <FlatList
        data={visible}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          // The original card of the worklist (BS-10), with the type and the status of the backend record as its tags.
          <RecordCard
            item={{
              id: item.id,
              patientName: item.patientName || 'Bệnh nhân chưa có tên',
              recordId: recordCode(item.id),
              status: 'in_progress',
              createdAt: '',
            }}
            now={new Date()}
            tags={
              <>
                <RecordTypeTag type={item.type} />
                <RecordStatusTag status={item.status} />
              </>
            }
            footerEnd={`Mã BN ${item.patientId}`}
            onPress={() => openRecord(item)}
          />
        )}
        ItemSeparatorComponent={Separator}
        ListHeaderComponent={header}
        ListEmptyComponent={
          needle && state.items.length > 0 ? (
            // A search that matches nothing: the microscope of BS-21, as on the patient search.
            <View>
              <NotFoundState query={query.trim()} mode="name" />
              {state.hasMore ? (
                <ThemedText themeColor="inkSecondary" style={styles.empty}>
                  Chỉ tìm trong các hồ sơ đã tải. Kéo xuống để tải thêm.
                </ThemedText>
              ) : null}
            </View>
          ) : (
            <ThemedText themeColor="inkSecondary" style={styles.empty}>
              {empty}
            </ThemedText>
          )
        }
        ListFooterComponent={footer}
        onEndReached={() => loadMore()}
        onEndReachedThreshold={0.5}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => loadFirstPage(true)} tintColor={Colors.primary} />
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
  header: {
    gap: 16,
    marginBottom: 12,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  titleText: {
    flex: 1,
  },
  title: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: 600,
  },
  count: {
    fontSize: 13,
    lineHeight: 20,
  },
  createButton: {
    minWidth: 128,
  },
  chips: {
    gap: 8,
  },
  separator: {
    height: 12,
  },
  footer: {
    paddingVertical: 16,
  },
  empty: {
    paddingVertical: 24,
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
  },
});
