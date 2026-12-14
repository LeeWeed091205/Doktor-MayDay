import { StyleSheet, View } from 'react-native';

import { ApiError } from '@/shared/api/client';
import { AuthNoticeCard } from '@/shared/components/auth/auth-notice-card';
import { Button } from '@/shared/components/ui/button';

type LoadErrorProps = {
  title: string;
  error: unknown;
  onRetry?: () => void;
};

/**
 * Red card for a failed load of the medical record screens. Shows the backend's own Vietnamese message and its code,
 * which the doctor can pass on to IT.
 */
export function LoadError({ title, error, onRetry }: LoadErrorProps) {
  const message =
    error instanceof ApiError
      ? [error.message, error.code ? `(mã ${error.code})` : undefined].filter(Boolean).join(' ')
      : 'Đã có lỗi. Kiểm tra kết nối rồi thử lại.';

  return (
    <View style={styles.container}>
      <AuthNoticeCard tone="error" icon="CloseCircleFilled" title={title} message={message} />
      {onRetry ? <Button label="Thử lại" shape="pill" onPress={onRetry} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 8,
  },
});
