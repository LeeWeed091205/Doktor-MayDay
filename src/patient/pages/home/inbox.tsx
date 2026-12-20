import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  deletePatientNotification,
  listPatientNotifications,
  markAllRead,
  markNotificationRead,
  type PatientNotification,
  type PatientNotificationKind,
} from '@/patient/api/home';
import { ApiError } from '@/shared/api/client';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { NotificationEmptyIllustration } from '@/shared/components/illustrations/notification-empty';
import { InboxRow } from '@/patient/components/inbox-row';
import { ThemedText } from '@/shared/components/themed-text';
import { showAlert } from '@/shared/components/ui/dialog';
import { Colors, FontFamily } from '@/shared/constants/theme';

type Filter = 'all' | Extract<PatientNotificationKind, 'reminder' | 'doctor'>;

const FILTERS: readonly { value: Filter; label: string }[] = [
  { value: 'all', label: 'Tất cả' },
  { value: 'reminder', label: 'Nhắc nhập' },
  { value: 'doctor', label: 'Từ bác sĩ' },
];

/**
 * BN-65 "Thông báo": filter chips, the list, and "Đánh dấu đã đọc", which also clears the badge on the tab bar. Tapping a row
 * marks it read; the bin deletes it after a confirm.
 */
export default function InboxScreen() {
  const insets = useSafeAreaInsets();
  const [items, setItems] = useState<PatientNotification[]>([]);
  const [filter, setFilter] = useState<Filter>('all');
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    setFailed(false);
    listPatientNotifications()
      .then(setItems)
      .catch(() => setFailed(true));
  }, []);

  useFocusEffect(load);

  async function handleMarkAll() {
    try {
      await markAllRead();
      load();
    } catch {
      setFailed(true);
    }
  }

  /** Tapping a row marks it read at once on the screen, then on the server; a failure reads the list again. */
  function handleOpen(item: PatientNotification) {
    if (!item.unread) {
      return;
    }
    setItems((current) => current.map((other) => (other.id === item.id ? { ...other, unread: false } : other)));
    markNotificationRead(item.id).catch(load);
  }

  function handleDelete(item: PatientNotification) {
    showAlert('Xoá thông báo?', item.title, [
      { text: 'Huỷ', style: 'cancel' },
      {
        text: 'Xoá',
        style: 'destructive',
        onPress: () => {
          deletePatientNotification(item.id)
            .then(() => setItems((current) => current.filter((other) => other.id !== item.id)))
            .catch((error: unknown) => {
              showAlert('Không xoá được thông báo', error instanceof ApiError ? error.message : 'Kiểm tra kết nối mạng rồi thử lại.');
              load();
            });
        },
      },
    ]);
  }

  const shown = filter === 'all' ? items : items.filter((item) => item.kind === filter);

  return (
    <AuthBackground>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 8 }]}>
        <View style={styles.top}>
          <ThemedText accessibilityRole="header" style={styles.title}>
            Thông báo
          </ThemedText>
          <Pressable accessibilityRole="button" accessibilityLabel="Đánh dấu đã đọc" onPress={handleMarkAll} hitSlop={8}>
            <ThemedText themeColor="primary" style={styles.markAll}>
              Đánh dấu đã đọc
            </ThemedText>
          </Pressable>
        </View>

        <View accessibilityRole="radiogroup" style={styles.filters}>
          {FILTERS.map((option) => {
            const selected = option.value === filter;
            return (
              <Pressable
                key={option.value}
                accessibilityRole="radio"
                accessibilityLabel={option.label}
                accessibilityState={{ checked: selected }}
                onPress={() => setFilter(option.value)}
                style={[styles.chip, selected && styles.chipSelected]}>
                <ThemedText themeColor={selected ? 'onPrimary' : 'text'} style={[styles.chipText, selected && styles.chipTextSelected]}>
                  {option.label}
                </ThemedText>
              </Pressable>
            );
          })}
        </View>

        {failed ? (
          <ThemedText themeColor="error" style={styles.failed}>
            Không tải được thông báo. Kiểm tra kết nối mạng rồi thử lại.
          </ThemedText>
        ) : null}

        {shown.length === 0 && !failed ? (
          <View style={styles.emptyBox}>
            <NotificationEmptyIllustration />
            <ThemedText themeColor="inkSecondary" style={styles.emptyText}>
              {items.length === 0 ? 'Chưa có thông báo nào.' : 'Không có thông báo phù hợp.'}
            </ThemedText>
          </View>
        ) : (
          <View>
            {shown.map((item) => (
              <InboxRow key={item.id} item={item} onPress={() => handleOpen(item)} onDelete={() => handleDelete(item)} />
            ))}
          </View>
        )}

        <View style={styles.note}>
          <View style={styles.noteIcon}>
            <AntIcon name="LockOutlined" size={16} color={Colors.primary} />
          </View>
          <ThemedText style={styles.noteText}>
            Thông báo đẩy không chứa thông tin bệnh. Nội dung đầy đủ chỉ xem trong app.
          </ThemedText>
        </View>
      </ScrollView>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  emptyBox: {
    alignItems: 'center',
    gap: 4,
    paddingVertical: 16,
  },
  emptyText: {
    fontSize: 15,
    lineHeight: 22,
  },
  content: {
    gap: 14,
    paddingHorizontal: 24,
    paddingBottom: 12,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontFamily: FontFamily.heading,
    fontSize: 26,
    lineHeight: 34,
    fontWeight: 700,
  },
  markAll: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 600,
  },
  filters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: Colors.tagDefaultBorder,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipSelected: {
    borderColor: 'transparent',
    backgroundColor: Colors.primary,
  },
  chipText: {
    fontSize: 14,
    lineHeight: 22,
    fontWeight: 500,
  },
  chipTextSelected: {
    fontWeight: 600,
  },
  failed: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: 400,
  },
  note: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: Colors.primarySoft,
  },
  noteIcon: {
    paddingTop: 2,
  },
  noteText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 400,
  },
});
