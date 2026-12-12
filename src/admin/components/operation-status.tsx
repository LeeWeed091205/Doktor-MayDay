import { useEffect, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';

import type { AdminOperation, OperationPhase } from '@/admin/logic/use-admin-operation';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

// AD-72 note, not shown in the app: "Mỗi thao tác có trạng thái rõ bằng chữ + icon, không chỉ dựa vào màu. Thử lại tối đa
// 3 lần với backoff." Every phase below has an icon and a word; the 3 attempts and the backoff live in `useAdminOperation`.

type ShownPhase = Exclude<OperationPhase, 'idle'>;

type OperationStatusRowProps = {
  phase: ShownPhase;
  /** What the operation does, e.g. "Khoá tài khoản bs.minh". */
  detail: string;
  /** Attempt number; with `maxAttempts` it adds " · lần 2/3" to the detail of an error row. */
  attempt?: number;
  maxAttempts?: number;
  /** Shows the "Thử lại" action of an error row. Leave out when no attempt is left. */
  onRetry?: () => void;
};

/** The Ant "loading" glyph turns, as it does in the design. */
function Spinner({ color }: { color: string }) {
  const [turn] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const loop = Animated.loop(Animated.timing(turn, { toValue: 1, duration: 1000, easing: Easing.linear, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [turn]);

  const rotate = turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });

  return (
    <Animated.View style={{ transform: [{ rotate }] }}>
      <AntIcon name="LoadingOutlined" size={20} color={color} />
    </Animated.View>
  );
}

/** AD-72: one operation status row. "Đang xử lý" (blue), "Thành công" (green), "Lỗi — Thử lại" (red, with an action). */
export function OperationStatusRow({ phase, detail, attempt, maxAttempts, onRetry }: OperationStatusRowProps) {
  if (phase === 'error') {
    const title = onRetry ? 'Lỗi — Thử lại' : 'Lỗi';
    const attemptText = attempt !== undefined && maxAttempts !== undefined ? ` · lần ${attempt}/${maxAttempts}` : '';
    const text = `${detail}${attemptText}`;

    return (
      <View accessibilityLiveRegion="polite" style={[styles.row, styles.errorRow]}>
        <View style={styles.errorTile}>
          <AntIcon name="CloseCircleFilled" size={20} color={Colors.error} />
        </View>
        {/* Only the text is one accessible item, so the "Thử lại" button next to it stays reachable. */}
        <View accessible accessibilityLabel={`${title}. ${text}`} style={styles.text}>
          <ThemedText themeColor="error" style={styles.title}>
            {title}
          </ThemedText>
          <ThemedText style={styles.detail}>{text}</ThemedText>
        </View>
        {onRetry ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Thử lại" hitSlop={12} onPress={onRetry} style={styles.retry}>
            <ThemedText themeColor="primary" style={styles.retryLabel}>
              Thử lại
            </ThemedText>
          </Pressable>
        ) : null}
      </View>
    );
  }

  const running = phase === 'running';
  const title = running ? 'Đang xử lý' : 'Thành công';
  const ink = running ? Colors.primary : Colors.success;

  return (
    <View
      accessible
      accessibilityLabel={`${title}. ${detail}`}
      accessibilityLiveRegion="polite"
      style={[styles.row, running ? styles.runningRow : styles.successRow]}>
      {running ? <Spinner color={ink} /> : <AntIcon name="CheckCircleFilled" size={20} color={ink} />}
      <View style={styles.text}>
        <ThemedText themeColor={running ? 'primary' : 'success'} style={styles.title}>
          {title}
        </ThemedText>
        <ThemedText style={styles.detail}>{detail}</ThemedText>
      </View>
    </View>
  );
}

type OperationStatusProps = {
  operation: AdminOperation<unknown>;
  detail: string;
};

/**
 * Shows the state of a `useAdminOperation` as an AD-72 row; nothing while it is idle. After the last allowed attempt the
 * error row has no "Thử lại" and its title is just "Lỗi" (agent's wording: the SPEC only draws the case with attempts left).
 */
export function OperationStatus({ operation, detail }: OperationStatusProps) {
  if (operation.phase === 'idle') {
    return null;
  }

  return (
    <OperationStatusRow
      phase={operation.phase}
      detail={detail}
      attempt={operation.attempt}
      maxAttempts={operation.maxAttempts}
      onRetry={
        operation.phase === 'error' && operation.canRetry
          ? () => {
              void operation.retry();
            }
          : undefined
      }
    />
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 16,
  },
  runningRow: {
    backgroundColor: Colors.primarySoft,
  },
  successRow: {
    backgroundColor: Colors.successSoft,
  },
  // Design: white card, red border, a faint red drop shadow.
  errorRow: {
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: Colors.errorBorder,
    backgroundColor: Colors.background,
    shadowColor: Colors.error,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 7,
  },
  errorTile: {
    width: 34,
    height: 34,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: Colors.errorBorder,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.errorSoft,
  },
  text: {
    flex: 1,
  },
  title: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 600,
  },
  detail: {
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 400,
  },
  retry: {
    minHeight: 44,
    justifyContent: 'center',
  },
  retryLabel: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 600,
  },
});
