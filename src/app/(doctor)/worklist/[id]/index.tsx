import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getWorklistItem, type WorklistItem } from '@/doctor/api/worklist';
import { resetNotice } from '@/shared/auth/reset-error';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AuthNoticeCard } from '@/shared/components/auth/auth-notice-card';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { RecordDetail } from '@/doctor/components/worklist/record-detail';
import { Colors, FontFamily } from '@/shared/constants/theme';

type LoadState =
  | { kind: 'loading' }
  | { kind: 'ready'; item: WorklistItem; now: Date }
  | { kind: 'error'; error: unknown };

/** BS-11: detail of a record. With `readOnly=1`, or for a record that is not pending, there is no "Nhận hồ sơ" button. */
export default function RecordDetailScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id, readOnly } = useLocalSearchParams<{ id: string; readOnly?: string }>();
  const [state, setState] = useState<LoadState>({ kind: 'loading' });

  const load = useCallback(() => {
    let active = true;
    getWorklistItem(id)
      .then((item) => active && setState({ kind: 'ready', item, now: new Date() }))
      .catch((error: unknown) => active && setState({ kind: 'error', error }));
    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => load(), [load]);

  function handleRetry() {
    setState({ kind: 'loading' });
    load();
  }

  const canAccept = state.kind === 'ready' && state.item.status === 'pending' && readOnly !== '1';

  return (
    <AuthBackground>
      <View style={[styles.header, { marginTop: insets.top }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Quay lại"
          onPress={() => router.back()}
          style={styles.iconButton}>
          <AntIcon name="ArrowLeftOutlined" size={22} color={Colors.text} />
        </Pressable>
        <ThemedText accessibilityRole="header" style={styles.title}>
          Chi tiết hồ sơ
        </ThemedText>
        {/* The "more" menu has no design behind it yet: display only. */}
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.iconButton}>
          <AntIcon name="MoreOutlined" size={22} color={Colors.text} />
        </View>
      </View>

      {state.kind === 'loading' ? (
        <View style={styles.centered}>
          <ActivityIndicator color={Colors.primary} size="large" accessibilityLabel="Đang tải hồ sơ" />
        </View>
      ) : null}

      {state.kind === 'error' ? (
        <View style={styles.errorBox}>
          {/* Copy drafted by the agent: the design has no load-error state for BS-11. Needs designer sign-off. */}
          <AuthNoticeCard tone="error" icon="CloseCircleFilled" {...resetNotice(state.error, 'Không tải được hồ sơ')} />
          <Button label="Thử lại" shape="pill" onPress={handleRetry} />
        </View>
      ) : null}

      {state.kind === 'ready' ? (
        <ScrollView contentContainerStyle={styles.content}>
          <RecordDetail item={state.item} now={state.now} />
        </ScrollView>
      ) : null}

      {canAccept ? (
        <View style={[styles.actionBar, { paddingBottom: Math.max(insets.bottom, 16) }]}>
          <Button
            label="Nhận hồ sơ"
            shape="pill"
            onPress={() => router.push({ pathname: '/worklist/[id]/accept', params: { id } })}
          />
        </View>
      ) : null}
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
  iconButton: {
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
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorBox: {
    gap: 12,
    paddingTop: 4,
    paddingHorizontal: 24,
  },
  content: {
    paddingTop: 4,
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  // No fill and no divider, so the page gradient (`--scr-bg`) shows through to the bottom edge.
  actionBar: {
    paddingTop: 12,
    paddingHorizontal: 24,
  },
});
