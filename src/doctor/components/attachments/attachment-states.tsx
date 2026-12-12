import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { AuthNoticeCard } from '@/shared/components/auth/auth-notice-card';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { Colors } from '@/shared/constants/theme';

// The design has no loading, error or empty state for the lab and photo screens: all copy of the screens that use these
// is drafted by the agent and needs designer sign-off.

/** Spinner shown while a lab or photo screen loads. */
export function AttachmentLoading() {
  return (
    <View accessible accessibilityLabel="Đang tải" style={styles.loading}>
      <ActivityIndicator color={Colors.primary} />
    </View>
  );
}

type AttachmentErrorProps = {
  title: string;
  /** HTTP status of the failed request, shown as the error code. */
  status?: number;
  traceId?: string;
  onRetry: () => void;
};

/** Red notice card with the error code and a "Thử lại" button. */
export function AttachmentError({ title, status, traceId, onRetry }: AttachmentErrorProps) {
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

/** Plain centred line for a list with nothing in it. */
export function AttachmentEmpty({ text }: { text: string }) {
  return (
    <ThemedText themeColor="inkSecondary" style={styles.empty}>
      {text}
    </ThemedText>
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
  empty: {
    paddingVertical: 24,
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
  },
});
