import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  DELETION_SCOPE,
  getDeletionRequest,
  processDeletionRequest,
  rejectDeletionRequest,
  type DeletionOutcome,
} from '@/admin/api/export';
import { DeletionScopeRow } from '@/admin/components/deletion-scope-row';
import { MONO_FONT } from '@/admin/components/detail-field';
import { OperationStatus } from '@/admin/components/operation-status';
import { AdminScreenHeader } from '@/admin/components/screen-header';
import { AdminResourceView } from '@/admin/components/states';
import { useAdminOperation } from '@/admin/logic/use-admin-operation';
import { useAdminResource } from '@/admin/logic/use-admin-resource';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { StatusBadge } from '@/shared/components/ui/status-badge';
import { Colors, FontFamily } from '@/shared/constants/theme';
import { mockOnlyScreen } from '@/admin/logic/mock-only';

// Design note under the phone, not shown in the app: "Thời hạn xử lý và phạm vi xoá chờ BA chốt." Both wait for the BA
// (SPEC): the "Còn 9 ngày" label is a constant of the mock and the scope is fixed (`DELETION_SCOPE`), with no control to change it.

function labelsOf(ids: string[]): string {
  return ids.map((id) => DELETION_SCOPE.find((item) => item.id === id)?.label ?? id).join(', ');
}

/** The result lines shown after the request is processed; their content comes from `planDeletion` (via `outcome`). */
function outcomeLines(outcome: DeletionOutcome): string[] {
  return [
    outcome.deleted.length > 0 ? `Đã xoá: ${labelsOf(outcome.deleted)}` : null,
    outcome.anonymized.length > 0 ? `Đã ẩn danh hoá: ${labelsOf(outcome.anonymized)}` : null,
    outcome.retained.length > 0 ? `Giữ nguyên: ${labelsOf(outcome.retained)}` : null,
  ].filter((line): line is string => line !== null);
}

/**
 * AD-65 "Yêu cầu xoá dữ liệu": the one request of a patient (BN 5e02…b17). The scope is fixed: account and PII and the lesion
 * photos are deleted, clinical records are only anonymized, the system log is never deleted. Both actions need a reason.
 */
function AdminDeletionRequestScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const resource = useAdminResource(getDeletionRequest);
  const { reload } = resource;

  const [reason, setReason] = useState('');
  const [reasonFocused, setReasonFocused] = useState(false);

  const requestId = resource.state.kind === 'ready' ? resource.state.data.requestId : '';
  const patientRef = resource.state.kind === 'ready' ? resource.state.data.patientRef : '';
  const processOperation = useAdminOperation(() => processDeletionRequest({ requestId, reason }));
  const rejectOperation = useAdminOperation(() => rejectDeletionRequest({ requestId, reason }));
  const busy = processOperation.phase === 'running' || rejectOperation.phase === 'running';

  async function runAndReload(run: () => Promise<boolean>) {
    if (await run()) {
      reload();
    }
  }

  function confirmProcess() {
    // Needs designer sign-off: the dialog text is the agent's wording. ASSUMPTION: the action cannot be undone, so it asks first.
    Alert.alert(
      'Xử lý yêu cầu xoá?',
      'Dữ liệu trong phạm vi xoá sẽ bị xoá, bệnh án lâm sàng được ẩn danh hoá, nhật ký giữ nguyên.',
      [
        { text: 'Huỷ', style: 'cancel' },
        {
          text: 'Xử lý',
          style: 'destructive',
          onPress: () => {
            void runAndReload(processOperation.run);
          },
        },
      ],
    );
  }

  return (
    <AuthBackground>
      <AdminScreenHeader
        title="Yêu cầu xoá dữ liệu"
        subtitle={resource.state.kind === 'ready' ? resource.state.data.lawLabel : undefined}
        onBack={() => router.back()}
      />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
        <AdminResourceView
          resource={resource}
          // Needs designer sign-off: the error title is the agent's wording.
          errorTitle="Không tải được yêu cầu xoá"
          emptyTitle="">
          {(request) => {
            const pending = request.status === 'pending';
            const canAct = reason.trim() !== '' && !busy && pending;

            return (
              <>
                <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
                  <View style={styles.card}>
                    <View style={styles.cardTop}>
                      <ThemedText style={styles.patient}>{request.patientRef}</ThemedText>
                      <StatusBadge label={`Còn ${request.daysLeft} ngày`} tone="warning" />
                    </View>
                    <ThemedText themeColor="inkSecondary" style={styles.submitted}>
                      {request.submittedLabel}
                    </ThemedText>
                  </View>

                  <View style={styles.scope}>
                    <ThemedText accessibilityRole="header" themeColor="inkTertiary" style={styles.section}>
                      PHẠM VI XOÁ
                    </ThemedText>
                    {/* The fourth item (system log) is said in the info block below, as in the design. */}
                    {request.scope.slice(0, 3).map((item) => (
                      <DeletionScopeRow key={item.id} item={item} />
                    ))}
                  </View>

                  <View style={styles.info}>
                    <AntIcon name="InfoCircleFilled" size={16} color={Colors.primary} />
                    <ThemedText style={styles.infoText}>
                      Nhật ký hệ thống không bị xoá. Kết quả xử lý gửi lại bệnh nhân và ghi nhật ký.
                    </ThemedText>
                  </View>

                  <View style={styles.reason}>
                    <ThemedText themeColor="inkSecondary" style={styles.reasonLabel}>
                      Lý do <ThemedText themeColor="error" style={styles.reasonLabel}>*</ThemedText>
                    </ThemedText>
                    {/* The design shows "Bệnh nhân rút đồng ý tham gia" as a filled example; it is the placeholder here. */}
                    <TextInput
                      accessibilityLabel="Lý do (bắt buộc)"
                      placeholder="Bệnh nhân rút đồng ý tham gia"
                      placeholderTextColor={Colors.inkTertiary}
                      value={reason}
                      onChangeText={setReason}
                      editable={pending}
                      onFocus={() => setReasonFocused(true)}
                      onBlur={() => setReasonFocused(false)}
                      multiline
                      textAlignVertical="top"
                      style={[styles.reasonInput, reasonFocused && styles.reasonInputFocused]}
                    />
                  </View>

                  {/* Needs designer sign-off: `detail` and the result card are the agent's wording. */}
                  <OperationStatus operation={processOperation} detail={`Yêu cầu xoá ${patientRef}`} />
                  <OperationStatus operation={rejectOperation} detail={`Yêu cầu xoá ${patientRef}`} />

                  {request.status === 'processed' && request.outcome ? (
                    <View style={styles.result}>
                      <ThemedText accessibilityRole="header" style={styles.cardTitle}>
                        Đã xử lý yêu cầu
                      </ThemedText>
                      {outcomeLines(request.outcome).map((line) => (
                        <ThemedText key={line} style={styles.resultLine}>
                          {line}
                        </ThemedText>
                      ))}
                    </View>
                  ) : null}
                  {request.status === 'rejected' ? (
                    <View style={styles.result}>
                      <ThemedText style={styles.resultLine}>{`Đã từ chối: ${request.resolutionReason ?? ''}`}</ThemedText>
                    </View>
                  ) : null}
                </ScrollView>

                <View style={[styles.actions, { paddingBottom: 8 + insets.bottom }]}>
                  <Button
                    shape="pill"
                    label="Xử lý yêu cầu"
                    disabled={!canAct}
                    loading={processOperation.phase === 'running'}
                    onPress={confirmProcess}
                  />
                  <Button
                    shape="pill"
                    variant="secondary"
                    label="Từ chối có lý do"
                    disabled={!canAct}
                    loading={rejectOperation.phase === 'running'}
                    onPress={() => {
                      void runAndReload(rejectOperation.run);
                    }}
                  />
                </View>
              </>
            );
          }}
        </AdminResourceView>
      </KeyboardAvoidingView>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  // Design: padding 6 24 16, gap 12.
  content: {
    gap: 12,
    paddingTop: 6,
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  // Design: white card, 1 px border, radius 16, padding 14, gap 6.
  card: {
    gap: 6,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  patient: {
    flex: 1,
    fontFamily: MONO_FONT,
    fontSize: 14,
    lineHeight: 21,
    fontWeight: 600,
  },
  submitted: {
    fontSize: 13,
    lineHeight: 19,
  },
  scope: {
    gap: 8,
  },
  section: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 600,
    letterSpacing: 0.8,
  },
  info: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: Colors.primarySoft,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 20,
  },
  reason: {
    gap: 6,
  },
  reasonLabel: {
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 500,
  },
  reasonInput: {
    minHeight: 72,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.tagDefaultBorder,
    color: Colors.text,
    fontFamily: FontFamily.body,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 400,
  },
  reasonInputFocused: {
    borderColor: Colors.primary,
  },
  result: {
    gap: 4,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
  },
  cardTitle: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  resultLine: {
    fontSize: 14,
    lineHeight: 21,
  },
  // Design: padding 12 24 8, gap 8, transparent with no line (the design's colour mode; only its mono mode draws white and a line).
  actions: {
    gap: 8,
    paddingTop: 12,
    paddingHorizontal: 24,
  },
});

export default mockOnlyScreen(AdminDeletionRequestScreen, 'Yêu cầu xoá dữ liệu');
