import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { AuthNoticeCard } from '@/shared/components/auth/auth-notice-card';
import { Button } from '@/shared/components/ui/button';
import { Colors } from '@/shared/constants/theme';

// The design has no loading or error state for BS-60: the copy below is drafted by the agent and needs designer sign-off.

/** Spinner shown while the profile loads. */
export function ProfileLoading() {
  return (
    <View accessible accessibilityLabel="Đang tải hồ sơ" style={styles.loading}>
      <ActivityIndicator color={Colors.primary} />
    </View>
  );
}

type ProfileErrorProps = {
  /** Heading of the card; defaults to the profile's own. The settings and template screens pass theirs. */
  title?: string;
  /** HTTP status of the failed request, shown as the error code. */
  status?: number;
  traceId?: string;
  onRetry: () => void;
};

/** Red notice card with the error code and a "Thử lại" button. */
export function ProfileError({ title = 'Không tải được hồ sơ', status, traceId, onRetry }: ProfileErrorProps) {
  const errorCode = [status !== undefined ? `Mã lỗi: ${status}` : undefined, traceId ? `trace ${traceId}` : undefined]
    .filter(Boolean)
    .join(' · ');

  return (
    <View style={styles.error}>
      <AuthNoticeCard
        tone="error"
        icon="CloseCircleFilled"
        title={title}
        message={errorCode ? `${errorCode}.` : 'Kiểm tra kết nối rồi thử lại.'}
      />
      <Button label="Thử lại" shape="pill" onPress={onRetry} />
    </View>
  );
}

const styles = StyleSheet.create({
  loading: {
    paddingVertical: 48,
    alignItems: 'center',
  },
  error: {
    gap: 16,
  },
});
