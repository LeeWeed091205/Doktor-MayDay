import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ApiError } from '@/shared/api/client';
import {
  acknowledgeNotification,
  deleteNotification,
  isToday,
  listNotifications,
  NotificationApiError,
  type NotificationItem,
} from '@/doctor/api/notifications';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { EmptyNotifications } from '@/doctor/components/notifications/empty-notifications';
import { InboxHeader } from '@/doctor/components/notifications/inbox-header';
import { InboxError, InboxSkeleton } from '@/doctor/components/notifications/inbox-states';
import { NotificationCard } from '@/doctor/components/notifications/notification-card';
import { NotificationFilters, type NotificationFilterValue } from '@/doctor/components/notifications/notification-filters';
import { NotificationGroup } from '@/doctor/components/notifications/notification-group';
import { UndoToast } from '@/doctor/components/notifications/undo-toast';

type LoadState = { kind: 'loading' } | { kind: 'ready'; items: NotificationItem[] } | { kind: 'error'; error: unknown };

/** How long "Hoàn tác" stays: the delete is sent to the backend only after it. */
const UNDO_MS = 5000;

function matches(item: NotificationItem, filter: NotificationFilterValue): boolean {
  if (filter === 'alerts') {
    return item.level === 'urgent' || item.level === 'review';
  }
  if (filter === 'unread') {
    return item.unread;
  }
  return true;
}

/**
 * Tab "Thông báo": BS-50 (inbox). Only the urgent row opens a detail (BS-51). A delete is held back for 5 s so "Hoàn tác"
 * can cancel it: the card hides at once and `DELETE /notifications/{id}` is sent when the toast ends (the backend has no undo).
 */
export default function NotificationsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [state, setState] = useState<LoadState>({ kind: 'loading' });
  const [filter, setFilter] = useState<NotificationFilterValue>('all');
  // The card hidden while its delete waits for the toast to end.
  const [pendingId, setPendingId] = useState<string | null>(null);
  const pending = useRef<{ id: string; timer: ReturnType<typeof setTimeout> } | null>(null);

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

  function patchItems(change: (items: NotificationItem[]) => NotificationItem[]) {
    setState((current) => (current.kind === 'ready' ? { kind: 'ready', items: change(current.items) } : current));
  }

  const seen = (item: NotificationItem): NotificationItem => ({ ...item, unread: false, status: 'seen' });

  // The cards change at once; a failed call loads the real state again.
  function markRead(id: string) {
    patchItems((items) => items.map((item) => (item.id === id ? seen(item) : item)));
    acknowledgeNotification(id).catch(() => load());
  }

  function markAll() {
    const ids = items.filter((item) => item.unread).map((item) => item.id);
    patchItems((all) => all.map((item) => (ids.includes(item.id) ? seen(item) : item)));
    Promise.all(ids.map((id) => acknowledgeNotification(id))).catch(() => load());
  }

  /** Sends the held delete now (a second delete, or leaving the screen) and drops the card for good. */
  const commitDelete = useCallback(() => {
    const held = pending.current;
    if (!held) {
      return;
    }
    clearTimeout(held.timer);
    pending.current = null;
    setPendingId(null);
    patchItems((all) => all.filter((item) => item.id !== held.id));
    deleteNotification(held.id).catch(() => load());
  }, [load]);

  function remove(id: string) {
    commitDelete();
    pending.current = { id, timer: setTimeout(commitDelete, UNDO_MS) };
    setPendingId(id);
  }

  function undo() {
    if (pending.current) {
      clearTimeout(pending.current.timer);
      pending.current = null;
    }
    setPendingId(null);
  }

  // Leaving the screen while a delete waits: the doctor did ask for it, so it is sent.
  useEffect(() => commitDelete, [commitDelete]);

  function handleRetry() {
    setState({ kind: 'loading' });
    load();
  }

  const items = state.kind === 'ready' ? state.items.filter((item) => item.id !== pendingId) : [];
  // The chips count what is on the screen: the newest page the backend returned, minus a card waiting to be deleted.
  const counts: Record<NotificationFilterValue, number> = {
    all: items.length,
    alerts: items.filter((item) => matches(item, 'alerts')).length,
    unread: items.filter((item) => matches(item, 'unread')).length,
  };
  const visible = items.filter((item) => matches(item, filter));
  const today = visible.filter((item) => isToday(item.createdAt));
  const earlier = visible.filter((item) => !isToday(item.createdAt));

  function card(item: NotificationItem) {
    // Only the urgent row has a detail screen (BS-51); tapping an unread one of the others marks it read.
    return (
      <NotificationCard
        key={item.id}
        item={item}
        onDelete={() => remove(item.id)}
        onPress={
          item.level === 'urgent'
            ? () => router.push({ pathname: '/notification/[id]', params: { id: item.id } })
            : item.unread
              ? () => markRead(item.id)
              : undefined
        }
      />
    );
  }

  return (
    <AuthBackground>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 8 }]}>
        <InboxHeader onMarkAll={markAll} canMarkAll={counts.unread > 0} />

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
            <NotificationFilters value={filter} counts={counts} onChange={setFilter} />
            {visible.length === 0 ? (
              <EmptyNotifications filter={filter} />
            ) : (
              <>
                <NotificationGroup title="Hôm nay" count={today.length}>
                  {today.map(card)}
                </NotificationGroup>
                <NotificationGroup title="Trước đó" count={earlier.length}>
                  {earlier.map(card)}
                </NotificationGroup>
              </>
            )}
          </>
        ) : null}
      </ScrollView>
      {pendingId ? (
        <View pointerEvents="box-none" style={[styles.toast, { bottom: insets.bottom + 96 }]}>
          <UndoToast onUndo={undo} />
        </View>
      ) : null}
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 18,
    paddingHorizontal: 24,
    paddingBottom: 120,
  },
  // Floats above the tab bar.
  toast: {
    position: 'absolute',
    left: 24,
    right: 24,
  },
});
