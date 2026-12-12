import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ApiError } from '@/shared/api/client';
import { listRecordTemplates, ProfileApiError, type RecordTemplateSummary } from '@/doctor/api/profile';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ProfileError, ProfileLoading } from '@/doctor/components/profile/profile-states';
import { TemplateFilter, type TemplateFilterValue } from '@/doctor/components/profile/template-filter';
import { TemplateRow } from '@/doctor/components/profile/template-row';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors, FontFamily } from '@/shared/constants/theme';

type LoadState = { kind: 'loading' } | { kind: 'ready'; items: RecordTemplateSummary[] } | { kind: 'error'; error: unknown };

function matches(item: RecordTemplateSummary, filter: TemplateFilterValue): boolean {
  return filter === 'all' || item.status === filter;
}

/** BS-64: record templates, read only. The "+" button and the text button of each card are display only for now. */
export default function TemplatesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [state, setState] = useState<LoadState>({ kind: 'loading' });
  const [filter, setFilter] = useState<TemplateFilterValue>('all');

  const load = useCallback(() => {
    let active = true;
    listRecordTemplates()
      .then((items) => active && setState({ kind: 'ready', items }))
      .catch((error: unknown) => active && setState({ kind: 'error', error }));
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => load(), [load]);

  function handleRetry() {
    setState({ kind: 'loading' });
    load();
  }

  const visible = state.kind === 'ready' ? state.items.filter((item) => matches(item, filter)) : [];

  return (
    <AuthBackground>
      <View style={{ paddingTop: insets.top }}>
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Quay lại"
            onPress={() => router.back()}
            style={styles.back}>
            <AntIcon name="ArrowLeftOutlined" size={22} color={Colors.text} />
          </Pressable>
          <ThemedText accessibilityRole="header" style={styles.title}>
            Mẫu bệnh án
          </ThemedText>
          <View accessible accessibilityLabel="Tạo mẫu mới" style={styles.add}>
            <AntIcon name="PlusOutlined" size={20} color={Colors.onPrimary} />
          </View>
        </View>
      </View>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: Math.max(insets.bottom, 16) + 8 }]}>
        {state.kind === 'loading' ? <ProfileLoading /> : null}

        {state.kind === 'error' ? (
          <ProfileError
            title="Không tải được mẫu bệnh án"
            status={state.error instanceof ApiError ? state.error.status : undefined}
            traceId={state.error instanceof ProfileApiError ? state.error.traceId : undefined}
            onRetry={handleRetry}
          />
        ) : null}

        {state.kind === 'ready' ? (
          <>
            <TemplateFilter value={filter} onChange={setFilter} />
            {visible.length === 0 ? (
              <ThemedText themeColor="inkSecondary" style={styles.empty}>
                Không có mẫu phù hợp.
              </ThemedText>
            ) : (
              <View style={styles.list}>
                {visible.map((item) => (
                  <TemplateRow key={item.id} template={item} />
                ))}
              </View>
            )}
            <View style={styles.note}>
              <View style={styles.noteIcon}>
                <AntIcon name="InfoCircleOutlined" size={16} color={Colors.inkTertiary} />
              </View>
              <ThemedText themeColor="inkSecondary" style={styles.noteText}>
                Mẫu đã có hồ sơ dùng thì không sửa hoặc xoá được. Hãy tạo phiên bản mới.
              </ThemedText>
            </View>
          </>
        ) : null}
      </ScrollView>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  header: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
  },
  back: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    flex: 1,
    fontFamily: FontFamily.heading,
    fontSize: 22,
    lineHeight: 30,
    fontWeight: 700,
  },
  add: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
  },
  content: {
    gap: 14,
    paddingTop: 4,
    paddingHorizontal: 24,
  },
  list: {
    gap: 12,
  },
  empty: {
    paddingVertical: 24,
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
  },
  note: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: Colors.fillQuaternary,
  },
  noteIcon: {
    paddingTop: 2,
  },
  noteText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 20,
  },
});
