import { Redirect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getApiBaseUrl } from '@/shared/api/client';
import { getWorklist, type WorklistResult, type WorklistStatus } from '@/doctor/api/worklist';
import { ThemedText } from '@/shared/components/themed-text';
import { ThemedView } from '@/shared/components/themed-view';
import { AlertBanner } from '@/shared/components/ui/alert-banner';
import { Button } from '@/shared/components/ui/button';
import { StatusBadge, type StatusTone } from '@/shared/components/ui/status-badge';
import { Colors, Radius, Spacing } from '@/shared/constants/theme';

type LoadState =
  | { status: 'loading' }
  | { status: 'ready'; result: WorklistResult }
  | { status: 'error'; message: string };

const STATUS_BADGE: Record<WorklistStatus, { label: string; tone: StatusTone }> = {
  pending: { label: 'Chờ nhận', tone: 'warning' },
  in_progress: { label: 'Đang xử lý', tone: 'info' },
  completed: { label: 'Hoàn tất', tone: 'success' },
};

/** Dev-only screen to see whether the API layer returns mock data or calls the backend. Not part of the product. */
export default function ApiDevScreen() {
  if (!__DEV__) {
    return <Redirect href="/" />;
  }

  return <ApiDevContent />;
}

// Kept separate from the guard above so the hooks never run conditionally.
function ApiDevContent() {
  const [state, setState] = useState<LoadState>({ status: 'loading' });

  const load = useCallback(() => {
    getWorklist()
      .then((result) => setState({ status: 'ready', result }))
      .catch((error: unknown) =>
        setState({ status: 'error', message: error instanceof Error ? error.message : 'Lỗi không xác định.' })
      );
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const retry = () => {
    setState({ status: 'loading' });
    load();
  };

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.container}>
        <ScrollView contentContainerStyle={styles.content}>
          <ThemedText type="subtitle">API: dữ liệu giả hay máy chủ</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            EXPO_PUBLIC_API_URL: {getApiBaseUrl() ?? 'chưa đặt (dùng dữ liệu giả)'}
          </ThemedText>

          {state.status === 'loading' && (
            <View style={styles.loading}>
              <ActivityIndicator color={Colors.primary} />
              <ThemedText>Đang tải danh sách...</ThemedText>
            </View>
          )}

          {state.status === 'error' && (
            <View style={styles.block}>
              <AlertBanner level={2} title="Không tải được danh sách" message={state.message} />
              <Button label="Thử lại" onPress={retry} />
            </View>
          )}

          {state.status === 'ready' && (
            <View style={styles.block}>
              <StatusBadge
                label={`nguồn: ${state.result.source}`}
                tone={state.result.source === 'mock' ? 'warning' : 'success'}
              />
              {state.result.items.map((item) => (
                <View key={item.id} style={styles.item}>
                  <View style={styles.itemText}>
                    <ThemedText style={styles.name}>{item.patientName}</ThemedText>
                    <ThemedText type="small" themeColor="textSecondary">
                      {item.recordId}
                    </ThemedText>
                  </View>
                  <StatusBadge {...STATUS_BADGE[item.status]} />
                </View>
              ))}
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: Spacing.three,
    gap: Spacing.three,
  },
  loading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  block: {
    gap: Spacing.three,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
    padding: Spacing.three,
    borderRadius: Radius.card,
    backgroundColor: Colors.surface,
  },
  itemText: {
    flex: 1,
  },
  name: {
    fontWeight: 600,
  },
});
