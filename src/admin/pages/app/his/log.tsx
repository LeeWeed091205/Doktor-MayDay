import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getSyncLog, keepDeletedRecordInApp, retrySyncIssue, type SyncIssue } from '@/admin/api/his';
import { OperationStatus, OperationStatusRow } from '@/admin/components/operation-status';
import { SegmentedTabs } from '@/admin/components/segmented-tabs';
import { AdminScreenHeader } from '@/admin/components/screen-header';
import { AdminEmptyState, AdminResourceView } from '@/admin/components/states';
import { SyncIssueRow } from '@/admin/components/sync-issue-row';
import { ADMIN_MAX_ATTEMPTS, RetryExhaustedError } from '@/admin/logic/retry';
import { useAdminOperation } from '@/admin/logic/use-admin-operation';
import { useAdminResource } from '@/admin/logic/use-admin-resource';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { Colors } from '@/shared/constants/theme';
import { mockOnlyScreen } from '@/admin/logic/mock-only';

type Tab = 'errors' | 'handled';
type RetryState = { phase: 'idle' } | { phase: 'running'; attempt: number } | { phase: 'success' } | { phase: 'failed'; message: string };

// AD-62 note, not shown in the app (it sits outside the phone frame of the design): "Thử lại tối đa 3 lần với backoff. Bản ghi bị
// xoá ở HIS không tự xoá trong app." The 3 attempts and the backoff live in `withRetry` (`retrySyncIssue`); the record that was
// deleted at the HIS is only marked "kept", nothing here deletes a record.

function isListed(issue: SyncIssue, tab: Tab): boolean {
  return tab === 'errors' ? issue.status === 'open' || issue.status === 'exhausted' : issue.status === 'resolved' || issue.status === 'kept';
}

/**
 * AD-62 "Log đồng bộ & xung đột": the problems of the last run. "Giữ trong app" keeps a record that was deleted at the HIS;
 * "Thử lại" runs the network retry with backoff and shows "lần n/3"; after the last attempt it asks for manual handling.
 */
function AdminHisLogScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const resource = useAdminResource(getSyncLog);
  const { reload } = resource;
  const [tab, setTab] = useState<Tab>('errors');
  const [retry, setRetry] = useState<RetryState>({ phase: 'idle' });

  const keepOperation = useAdminOperation(() => keepDeletedRecordInApp('deleted-at-his'));
  const retrying = retry.phase === 'running';
  const busy = keepOperation.phase === 'running' || retrying;

  // A success (also after a retry of the operation) reloads the log, so the card shows its new state.
  useEffect(() => {
    if (keepOperation.phase === 'success') {
      reload();
    }
  }, [keepOperation.phase, reload]);

  async function retryNetwork() {
    if (retrying) {
      return;
    }
    setRetry({ phase: 'running', attempt: 1 });
    try {
      await retrySyncIssue('network-lab', (attempt) => {
        setRetry({ phase: 'running', attempt });
      });
      setRetry({ phase: 'success' });
    } catch (error) {
      // Needs designer sign-off: the message is the agent's wording. It has no "Thử lại" button, because the limit is used up.
      setRetry({
        phase: 'failed',
        message:
          error instanceof RetryExhaustedError
            ? `Đã thử ${ADMIN_MAX_ATTEMPTS}/${ADMIN_MAX_ATTEMPTS} lần, chưa đồng bộ được. Cần xử lý thủ công.`
            : 'Không thể thử lại mục này.',
      });
    }
    reload();
  }

  const state = resource.state;
  const log = state.kind === 'ready' ? state.data : null;
  const networkOpen = log?.issues.find((issue) => issue.id === 'network-lab' && issue.status === 'open') ?? null;

  return (
    <AuthBackground>
      <AdminScreenHeader
        title="Log đồng bộ"
        subtitle={log ? `${log.runLabel} · ${log.errorCount} lỗi` : undefined}
        onBack={() => router.back()}
      />
      <ScrollView contentContainerStyle={styles.content}>
        {/* Needs designer sign-off: "Không tải được log đồng bộ" is the agent's wording. */}
        <AdminResourceView resource={resource} emptyTitle="" errorTitle="Không tải được log đồng bộ">
          {(data) => {
            const shown = data.issues.filter((issue) => isListed(issue, tab));
            return (
              <>
                {/* Design: two tabs "Lỗi · 14" and "Thành công"; "Xung đột", "Schema" and "Mạng" are the tags of the cards.
                    ASSUMPTION [Inference]: "Thành công" lists the issues that were handled ("Đã đồng bộ lại", "Đã giữ trong app"). */}
                <SegmentedTabs
                  value={tab}
                  onChange={setTab}
                  options={[
                    { value: 'errors', label: `Lỗi · ${data.errorCount}` },
                    { value: 'handled', label: 'Thành công' },
                  ]}
                />
                {shown.length === 0 ? (
                  // Needs designer sign-off: both empty titles are the agent's wording.
                  <AdminEmptyState title={tab === 'errors' ? 'Không có lỗi đồng bộ' : 'Chưa có bản ghi được đồng bộ lại'} />
                ) : (
                  shown.map((issue) => (
                    <SyncIssueRow
                      key={issue.id}
                      issue={issue}
                      actionDisabled={busy}
                      onAction={
                        issue.id === 'deleted-at-his'
                          ? () => void keepOperation.run()
                          : issue.id === 'network-lab'
                            ? () => void retryNetwork()
                            : undefined
                      }
                    />
                  ))
                )}
              </>
            );
          }}
        </AdminResourceView>

        {/* Needs designer sign-off: the status lines below are the agent's wording; AD-62 draws none. */}
        <OperationStatus operation={keepOperation} detail="Giữ bản ghi trong app" />
        {retry.phase === 'running' ? (
          <OperationStatusRow
            phase="running"
            detail={`Thử lại ${networkOpen?.recordCount ?? ''} bản ghi cận lâm sàng · lần ${retry.attempt}/${ADMIN_MAX_ATTEMPTS}`}
          />
        ) : null}
        {retry.phase === 'success' ? <OperationStatusRow phase="success" detail="Đã đồng bộ lại bản ghi cận lâm sàng" /> : null}
        {retry.phase === 'failed' ? (
          <View accessible accessibilityLabel={retry.message} accessibilityLiveRegion="polite" style={styles.failed}>
            <AntIcon name="CloseCircleFilled" size={20} color={Colors.error} />
            <ThemedText themeColor="error" style={styles.failedText}>
              {retry.message}
            </ThemedText>
          </View>
        ) : null}
      </ScrollView>

      {tab === 'errors' && networkOpen ? (
        <View style={[styles.actionBar, { paddingBottom: 8 + insets.bottom }]}>
          <Button
            label={`Thử lại ${networkOpen.recordCount} bản ghi`}
            shape="pill"
            loading={retrying}
            disabled={busy}
            onPress={() => void retryNetwork()}
          />
        </View>
      ) : null}
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  // Design: padding 6 24 16, gap 12.
  content: {
    gap: 12,
    paddingTop: 6,
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  failed: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.errorBorder,
    backgroundColor: Colors.errorSoft,
  },
  failedText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 500,
  },
  actionBar: {
    paddingTop: 12,
    paddingHorizontal: 24,
  },
});

export default mockOnlyScreen(AdminHisLogScreen, 'Log đồng bộ');
