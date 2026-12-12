import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { acknowledgeNotification, getNotification, type NotificationDetail } from '@/api/notifications';
import { resetNotice } from '@/auth/reset-error';
import { AuthBackground } from '@/components/shared/auth/auth-background';
import { AuthNoticeCard } from '@/components/shared/auth/auth-notice-card';
import { AntIcon } from '@/components/shared/icons/ant-icon';
import { AlertActionBar } from '@/components/doctor/notifications/alert-action-bar';
import { AlertDetail, EmergencyNotice } from '@/components/doctor/notifications/alert-detail';
import { CountdownCard } from '@/components/doctor/notifications/countdown-card';
import { NotificationStatusTag } from '@/components/doctor/notifications/status-tag';
import { ThemedText } from '@/components/shared/themed-text';
import { Button } from '@/components/shared/ui/button';
import { Colors, FontFamily } from '@/constants/theme';

type LoadState = { kind: 'loading' } | { kind: 'ready'; detail: NotificationDetail } | { kind: 'error'; error: unknown };

/** BS-51: detail of an urgent alert, with the acknowledge and "open record" actions. */
export default function NotificationDetailScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [state, setState] = useState<LoadState>({ kind: 'loading' });
  const [acknowledging, setAcknowledging] = useState(false);
  const [ackError, setAckError] = useState<unknown>();

  const load = useCallback(() => {
    let active = true;
    getNotification(id)
      .then((detail) => active && setState({ kind: 'ready', detail }))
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

  async function handleAcknowledge() {
    setAcknowledging(true);
    setAckError(undefined);
    try {
      await acknowledgeNotification(id);
      // The inbox reloads on focus and shows the row as seen.
      router.back();
    } catch (error) {
      // The button stays usable: a failed acknowledgement must not leave the doctor stuck on a spinner.
      setAckError(error);
      setAcknowledging(false);
    }
  }

  const header = (
    <View style={[styles.header, { marginTop: insets.top }]}>
      <Pressable accessibilityRole="button" accessibilityLabel="Quay lại" onPress={() => router.back()} style={styles.back}>
        <AntIcon name="ArrowLeftOutlined" size={22} color={Colors.text} />
      </Pressable>
      <ThemedText accessibilityRole="header" numberOfLines={1} style={styles.title}>
        Cảnh báo khẩn
      </ThemedText>
      {state.kind === 'ready' ? <NotificationStatusTag status={state.detail.status} level={state.detail.level} /> : null}
    </View>
  );

  if (state.kind !== 'ready') {
    return (
      <AuthBackground>
        {header}
        {state.kind === 'loading' ? (
          <View style={styles.centered}>
            <ActivityIndicator color={Colors.primary} size="large" accessibilityLabel="Đang tải cảnh báo" />
          </View>
        ) : (
          <View style={styles.errorBox}>
            {/* Copy drafted by the agent: the design has no load-error state for BS-51. Needs designer sign-off. */}
            <AuthNoticeCard tone="error" icon="CloseCircleFilled" {...resetNotice(state.error, 'Không tải được cảnh báo')} />
            <Button label="Thử lại" shape="pill" onPress={handleRetry} />
          </View>
        )}
      </AuthBackground>
    );
  }

  const { detail } = state;
  const recordId = detail.recordId;

  return (
    <AuthBackground>
      {header}
      <ScrollView contentContainerStyle={styles.content}>
        <EmergencyNotice />
        {detail.dueSeconds !== undefined && detail.dueTotalSeconds !== undefined ? (
          <CountdownCard
            initialSeconds={detail.dueSeconds}
            totalSeconds={detail.dueTotalSeconds}
            running={!acknowledging}
          />
        ) : null}
        <AlertDetail detail={detail} />
        {ackError !== undefined ? (
          // Copy drafted by the agent: the design has no failed-acknowledgement state. Needs designer sign-off.
          <AuthNoticeCard tone="error" icon="CloseCircleFilled" {...resetNotice(ackError, 'Chưa xác nhận được')} />
        ) : null}
      </ScrollView>
      <AlertActionBar
        acknowledging={acknowledging}
        onAcknowledge={handleAcknowledge}
        onOpenRecord={recordId ? () => router.push({ pathname: '/record/[id]', params: { id: recordId } }) : undefined}
      />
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
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorBox: {
    gap: 12,
    paddingTop: 16,
    paddingHorizontal: 24,
  },
  content: {
    gap: 10,
    paddingTop: 4,
    paddingHorizontal: 24,
    paddingBottom: 8,
  },
});
