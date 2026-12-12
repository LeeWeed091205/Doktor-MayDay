import * as Clipboard from 'expo-clipboard';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AuthNoticeCard } from '@/shared/components/auth/auth-notice-card';
import { Button } from '@/shared/components/ui/button';

type WorklistLoadErrorProps = {
  /** HTTP status of the failed request, shown as the error code. */
  status?: number;
  traceId?: string;
  /** Time of the last successful sync. */
  syncedAt?: string;
  onRetry: () => void;
};

/** BS-10b, load-error variant: red card with the error code, then "Thử lại" and "Sao chép mã lỗi". */
export function WorklistLoadError({ status, traceId, syncedAt, onRetry }: WorklistLoadErrorProps) {
  const [copied, setCopied] = useState(false);

  // "Mã lỗi: 503 · trace 7f3a-91c2": the text the doctor can paste into a message to the IT department.
  const errorCode = [status !== undefined ? `Mã lỗi: ${status}` : undefined, traceId ? `trace ${traceId}` : undefined]
    .filter(Boolean)
    .join(' · ');

  // The last fallback sentence is drafted by the agent: the design only shows the 503 case. Needs designer sign-off.
  const message =
    [errorCode ? `${errorCode}.` : undefined, syncedAt ? `Dữ liệu hiển thị là bản đồng bộ lúc ${syncedAt}.` : undefined]
      .filter(Boolean)
      .join(' ') || 'Kiểm tra kết nối rồi thử lại.';

  useEffect(() => {
    if (!copied) {
      return;
    }
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  async function handleCopy() {
    try {
      await Clipboard.setStringAsync(errorCode);
      setCopied(true);
    } catch {
      // Copying is a convenience; the code stays readable on screen.
    }
  }

  return (
    <View style={styles.container}>
      <AuthNoticeCard tone="error" icon="CloseCircleFilled" title="Không tải được danh sách hồ sơ" message={message} />
      <View style={styles.actions}>
        <View style={styles.action}>
          <Button label="Thử lại" shape="pill" onPress={onRetry} />
        </View>
        {errorCode ? (
          <View style={styles.action}>
            {/* "Đã sao chép" is drafted by the agent as feedback for the copy; the design has no such state. */}
            <Button
              label={copied ? 'Đã sao chép' : 'Sao chép mã lỗi'}
              variant="secondary"
              shape="pill"
              onPress={handleCopy}
            />
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 8,
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
  },
  action: {
    flex: 1,
  },
});
