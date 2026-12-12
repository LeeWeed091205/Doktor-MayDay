import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';
import type { SaveStatus } from '@/patient/logic/record/record-draft';

// How long "Đã lưu" stays next to a question; the header of the step keeps saying it after that.
const SAVED_VISIBLE_MS = 2000;

type SaveBadgeProps = {
  status: SaveStatus | undefined;
  onRetry: () => void;
};

/**
 * Save state of one question: "Lưu trên máy" while offline, "Đang lưu", then "Đã lưu" for a moment, or "Lỗi lưu" with "Thử lại" until it works. The caller
 * gives it `key={status}` so every new save starts with a fresh timer.
 * ASSUMPTION: BN-72 draws the three states as a list and no screen draws them next to a question, so this small line is not
 * from the design. It uses the colours of the header's "Đã lưu" (success), the info and error tokens.
 */
export function SaveBadge({ status, onRetry }: SaveBadgeProps) {
  const [expired, setExpired] = useState(false);

  useEffect(() => {
    if (status !== 'saved') {
      return;
    }
    const timer = setTimeout(() => setExpired(true), SAVED_VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [status]);

  if (!status || (status === 'saved' && expired)) {
    return null;
  }

  if (status === 'failed') {
    return (
      <View accessibilityRole="alert" style={styles.row}>
        <AntIcon name="ExclamationCircleFilled" size={12} color={Colors.error} />
        <ThemedText themeColor="error" style={styles.text}>
          Lỗi lưu
        </ThemedText>
        <Pressable accessibilityRole="button" accessibilityLabel="Thử lại" hitSlop={12} onPress={onRetry}>
          <ThemedText themeColor="primary" style={[styles.text, styles.retry]}>
            Thử lại
          </ThemedText>
        </Pressable>
      </View>
    );
  }

  // BN-72 colours "Lưu trên máy" with the gold of the sync card.
  if (status === 'queued') {
    return (
      <View accessibilityLiveRegion="polite" style={styles.row}>
        <AntIcon name="SyncOutlined" size={12} color={Colors.tagGoldText} />
        <ThemedText style={[styles.text, { color: Colors.tagGoldText }]}>Lưu trên máy</ThemedText>
      </View>
    );
  }

  const saving = status === 'saving';
  return (
    <View accessibilityLiveRegion="polite" style={styles.row}>
      <AntIcon name={saving ? 'SyncOutlined' : 'CheckCircleFilled'} size={12} color={saving ? Colors.info : Colors.success} />
      <ThemedText themeColor={saving ? 'info' : 'success'} style={styles.text}>
        {saving ? 'Đang lưu' : 'Đã lưu'}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  text: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 600,
  },
  retry: {
    textDecorationLine: 'underline',
  },
});
