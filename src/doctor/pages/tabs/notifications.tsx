import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ApiError } from '@/shared/api/client';
import {
  acknowledgeNotification,
  listNotifications,
  NotificationApiError,
  type NotificationItem,
} from '@/doctor/api/notifications';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { InboxFilter, type InboxFilterValue } from '@/doctor/components/notifications/inbox-filter';
import { InboxHeader } from '@/doctor/components/notifications/inbox-header';
import { InboxEmpty, InboxError, InboxSkeleton } from '@/doctor/components/notifications/inbox-states';
import { NotificationRow } from '@/doctor/components/notifications/notification-row';
import { ThemedText } from '@/shared/components/themed-text';

type LoadState = { kind: 'loading' } | { kind: 'ready'; items: NotificationItem[] } | { kind: 'error'; error: unknown };

function matches(item: NotificationItem, filter: InboxFilterValue): boolean {
  if (filter === 'alerts') {
    return item.level === 'urgent' || item.level === 'review';
  }
  if (filter === 'unread') {
    return item.unread;
  }
  return true;
}

/** Tab "Thông báo": BS-50 (inbox). Only the urgent row opens a detail (BS-51). */
export default function NotificationsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [state, setState] = useState<LoadState>({ kind: 'loading' });
  const [filter, setFilter] = useState<InboxFilterValue>('all');

  const load = useCallback(() => {
    let active = true;
    listNotifications()
      .then((result) => active && setState({ kind: 'ready', items: result.items }))
      .catch((error: unknown) => active && setState({ kind: 'error', error }));
    return () => {
      active = false;
    };
  }, []);

  // Loads on every focus, so an alert acknowledged on BS-51 shows as seen when the doctor comes back.
  useFocusEffect(load);

  function markRead(id: string) {
    acknowledgeNotification(id)
      .then(() => load())
      .catch((error: unknown) => setState({ kind: 'error', error }));
  }

  function handleRetry() {
    setState({ kind: 'loading' });
    load();
  }

  const items = state.kind === 'ready' ? state.items : [];
  // ASSUMPTION [Unverified]: the design's numbers (12 / 2 / 3) cannot be derived from its 5 sample rows, so the chips
  // count the rows actually in the mock data (checkpoint decision `compute`, 2026-12-08).
  const counts: Record<InboxFilterValue, number> = {
    all: items.length,
    alerts: items.filter((item) => matches(item, 'alerts')).length,
    unread: items.filter((item) => matches(item, 'unread')).length,
  };
  const visible = items.filter((item) => matches(item, filter));

  return (
    <AuthBackground>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 8 }]}>
        <InboxHeader />

        {state.kind === 'loading' ? <InboxSkeleton /> : null}

        {state.kind === 'error' ? (
          <InboxError
            status={state.error instanceof ApiError ? state.error.status : undefined}
            traceId={state.error instanceof NotificationApiError ? state.error.traceId : undefined}
            onRetry={handleRetry}
          />
        ) : null}

        {state.kind === 'ready' ? (
          <>
            <InboxFilter value={filter} counts={counts} onChange={setFilter} />
            {visible.length === 0 ? (
              <InboxEmpty filtered={items.length > 0} />
            ) : (
              <>
                <ThemedText themeColor="inkTertiary" style={styles.section}>
                  HÔM NAY
                </ThemedText>
                <View style={styles.list}>
                  {visible.map((item) => (
                    // Only the urgent row has a detail screen (BS-51); tapping an unread one of the others marks it read.
                    <NotificationRow
                      key={item.id}
                      item={item}
                      onPress={
                        item.level === 'urgent'
                          ? () => router.push({ pathname: '/notification/[id]', params: { id: item.id } })
                          : item.unread
                            ? () => markRead(item.id)
                            : undefined
                      }
                    />
                  ))}
                </View>
              </>
            )}
          </>
        ) : null}
      </ScrollView>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 20,
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  section: {
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 600,
  },
  // The design pulls the list 6 px up under the "HÔM NAY" label.
  list: {
    gap: 10,
    marginTop: -6,
  },
});
