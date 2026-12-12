import { Pressable, StyleSheet, View } from 'react-native';

import type { SyncIssue, SyncIssueKind } from '@/admin/api/his';
import { ADMIN_MAX_ATTEMPTS } from '@/admin/logic/retry';
import { ThemedText } from '@/shared/components/themed-text';
import { StatusBadge, type StatusTone } from '@/shared/components/ui/status-badge';
import { Colors } from '@/shared/constants/theme';

type SyncIssueRowProps = {
  issue: SyncIssue;
  /** Shows `issue.actionLabel` as a button while the issue is open. Without it the label is plain text (AD-62 "Cần cập nhật ánh xạ"). */
  onAction?: () => void;
  actionDisabled?: boolean;
};

const TONE: Record<SyncIssueKind, StatusTone> = { conflict: 'error', schema: 'warning', network: 'neutral' };

// Needs designer sign-off: the three state labels are the agent's wording; AD-62 draws only the open state.
const STATUS_LABEL: Partial<Record<SyncIssue['status'], string>> = {
  kept: 'Đã giữ trong app',
  resolved: 'Đã đồng bộ lại',
  exhausted: `Đã thử ${ADMIN_MAX_ATTEMPTS} lần`,
};

/** One problem of the sync log (AD-62): a category tag with the title, the detail and the action or the state in words. */
export function SyncIssueRow({ issue, onAction, actionDisabled = false }: SyncIssueRowProps) {
  const stateLabel = STATUS_LABEL[issue.status];

  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <StatusBadge label={issue.categoryLabel} tone={TONE[issue.kind]} />
        <ThemedText style={styles.title}>{issue.title}</ThemedText>
      </View>
      <ThemedText themeColor="inkSecondary" style={styles.detail}>
        {issue.detail}
      </ThemedText>
      {stateLabel ? (
        <ThemedText themeColor="inkSecondary" style={styles.action}>
          {stateLabel}
        </ThemedText>
      ) : onAction ? (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: actionDisabled }}
          disabled={actionDisabled}
          hitSlop={8}
          onPress={onAction}
          style={styles.actionButton}>
          <ThemedText themeColor="primary" style={[styles.action, actionDisabled && styles.disabled]}>
            {issue.actionLabel}
          </ThemedText>
        </Pressable>
      ) : (
        <ThemedText themeColor="primary" style={styles.action}>
          {issue.actionLabel}
        </ThemedText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // Design: white card, radius 16, 1 px border, padding 14, gap 8.
  card: {
    gap: 8,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    flex: 1,
    fontSize: 14,
    lineHeight: 21,
    fontWeight: 600,
  },
  detail: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: 400,
  },
  actionButton: {
    alignSelf: 'flex-start',
    minHeight: 32,
    justifyContent: 'center',
  },
  action: {
    fontSize: 14,
    lineHeight: 21,
    fontWeight: 600,
  },
  disabled: {
    opacity: 0.4,
  },
});
