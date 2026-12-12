import { StyleSheet, View } from 'react-native';

import { AuthNoticeCard } from '@/shared/components/auth/auth-notice-card';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { Colors } from '@/shared/constants/theme';

// The design has no loading, error or empty state for BS-50: all copy below is drafted by the agent and needs designer
// sign-off. The shapes reuse the row's card (radius 16, 1 px border) and the auth notice card.

/** Grey placeholder rows with the size of the real ones, shown while the inbox loads. */
export function InboxSkeleton() {
  return (
    <View accessible accessibilityLabel="Đang tải thông báo" style={styles.skeletonList}>
      {[0, 1, 2, 3].map((key) => (
        <View key={key} style={styles.skeletonRow}>
          <View style={styles.skeletonTile} />
          <View style={styles.skeletonBody}>
            <View style={[styles.skeletonLine, { width: '30%' }]} />
            <View style={[styles.skeletonLine, { width: '80%' }]} />
            <View style={[styles.skeletonLine, { width: '55%' }]} />
          </View>
        </View>
      ))}
    </View>
  );
}

type InboxErrorProps = {
  /** HTTP status of the failed request, shown as the error code. */
  status?: number;
  traceId?: string;
  onRetry: () => void;
};

/** Red notice card with the error code and a "Thử lại" button. */
export function InboxError({ status, traceId, onRetry }: InboxErrorProps) {
  const errorCode = [status !== undefined ? `Mã lỗi: ${status}` : undefined, traceId ? `trace ${traceId}` : undefined]
    .filter(Boolean)
    .join(' · ');

  return (
    <View style={styles.error}>
      <AuthNoticeCard
        tone="error"
        icon="CloseCircleFilled"
        title="Không tải được thông báo"
        message={errorCode ? `${errorCode}.` : 'Kiểm tra kết nối rồi thử lại.'}
      />
      <Button label="Thử lại" shape="pill" onPress={onRetry} />
    </View>
  );
}

/** Shown when the filter or the inbox itself has no row. */
export function InboxEmpty({ filtered }: { filtered: boolean }) {
  return (
    <ThemedText themeColor="inkSecondary" style={styles.empty}>
      {filtered ? 'Không có thông báo phù hợp.' : 'Chưa có thông báo nào.'}
    </ThemedText>
  );
}

const styles = StyleSheet.create({
  skeletonList: {
    gap: 10,
  },
  skeletonRow: {
    flexDirection: 'row',
    gap: 12,
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
  },
  skeletonTile: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.fillTertiary,
  },
  skeletonBody: {
    flex: 1,
    gap: 8,
    justifyContent: 'center',
  },
  skeletonLine: {
    height: 12,
    borderRadius: 6,
    backgroundColor: Colors.fillTertiary,
  },
  error: {
    gap: 16,
  },
  empty: {
    paddingVertical: 24,
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
  },
});
