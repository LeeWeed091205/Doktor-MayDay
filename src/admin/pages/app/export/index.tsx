import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ExportBlockedError, getExportDraft, submitExportForReview } from '@/admin/api/export';
import { CheckRow } from '@/admin/components/check-row';
import { DetailCard, DetailField } from '@/admin/components/detail-field';
import { OperationStatus } from '@/admin/components/operation-status';
import { AdminScreenHeader } from '@/admin/components/screen-header';
import { AdminResourceView } from '@/admin/components/states';
import { useAdminOperation } from '@/admin/logic/use-admin-operation';
import { useAdminResource } from '@/admin/logic/use-admin-resource';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { MicroscopeIllustration } from '@/shared/components/auth/illustrations/microscope';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { Colors, FontFamily } from '@/shared/constants/theme';
import { Routes } from '@/routes';
import { mockOnlyScreen } from '@/admin/logic/mock-only';

// Design note under the phone, not shown in the app: "Người duyệt và phê duyệt 2 bước chờ chốt." The reviewer and the
// two-step approval wait for the BA (SPEC), so the screen only sends the request; nothing here names who approves.

/**
 * AD-63 "Xuất dataset nghiên cứu": the Zero-PII checks of the dataset and "Gửi duyệt xuất" with a required reason. The
 * authoritative PII scan runs when the request is sent; a finding blocks the request and opens AD-64.
 */
function AdminDataExportScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const resource = useAdminResource(getExportDraft);
  const { reload } = resource;
  const firstFocus = useRef(true);
  const blockedRef = useRef(false);

  const [reason, setReason] = useState('');
  const [reasonFocused, setReasonFocused] = useState(false);

  // The first focus is the mount, which already loads; later ones are a return from AD-64 (409 records after "Loại ...").
  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) {
        firstFocus.current = false;
        return;
      }
      reload();
    }, [reload]),
  );

  const operation = useAdminOperation(async () => {
    try {
      return await submitExportForReview({ reason, signed: true });
    } catch (error) {
      if (error instanceof ExportBlockedError) {
        // Not a failure to retry: the dataset really has PII. Handled after `run()` by going to AD-64.
        blockedRef.current = true;
        return null;
      }
      throw error;
    }
  });

  async function send() {
    const ok = await operation.run();
    if (ok && blockedRef.current) {
      blockedRef.current = false;
      operation.reset();
      router.push(Routes.admin.dataExportBlocked());
      return;
    }
    if (ok) {
      reload();
    }
  }

  return (
    <AuthBackground>
      <AdminScreenHeader
        title="Xuất dataset nghiên cứu"
        subtitle={resource.state.kind === 'ready' ? resource.state.data.stepLabel : undefined}
        illustration={<MicroscopeIllustration size={66} />}
        onBack={() => router.back()}
      />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
        <AdminResourceView
          resource={resource}
          // Needs designer sign-off: the error title is the agent's wording.
          errorTitle="Không tải được yêu cầu xuất"
          emptyTitle="">
          {(draft) => {
            const canSend = reason.trim() !== '' && operation.phase !== 'running' && !draft.submitted;
            const requestId = operation.phase === 'success' ? operation.result?.requestId : undefined;

            return (
              <>
                <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
                  <DetailCard>
                    <DetailField label="Đề tài" value={draft.project} />
                    <DetailField label="Hồ sơ" value={draft.recordsLabel} />
                    <DetailField label="Biến" value={draft.variablesLabel} />
                    <DetailField label="Định danh" value={draft.identity} />
                  </DetailCard>

                  <View style={styles.checks}>
                    <ThemedText accessibilityRole="header" style={styles.cardTitle}>
                      Kiểm tra tự động
                    </ThemedText>
                    {draft.checks.map((check) => (
                      <CheckRow key={check.id} state={check.state} label={check.label} />
                    ))}
                  </View>

                  <View style={styles.reason}>
                    <ThemedText themeColor="inkSecondary" style={styles.reasonLabel}>
                      Lý do{' '}
                      <ThemedText themeColor="error" style={styles.reasonLabel}>
                        *
                      </ThemedText>
                    </ThemedText>
                    {/* The design shows "Phân tích tỉ lệ endotype theo quý" as a filled example; it is the placeholder here. */}
                    <TextInput
                      accessibilityLabel="Lý do (bắt buộc)"
                      placeholder="Phân tích tỉ lệ endotype theo quý"
                      placeholderTextColor={Colors.inkTertiary}
                      value={reason}
                      onChangeText={setReason}
                      onFocus={() => setReasonFocused(true)}
                      onBlur={() => setReasonFocused(false)}
                      multiline
                      textAlignVertical="top"
                      style={[styles.reasonInput, reasonFocused && styles.reasonInputFocused]}
                    />
                  </View>

                  {/* ASSUMPTION [Inference]: the audit log is mandatory, so this ticked row cannot be switched off. */}
                  <View accessible accessibilityLabel="Ký số và ghi nhật ký, đã chọn, không tắt được" style={styles.signed}>
                    <View style={styles.box}>
                      <ThemedText themeColor="onPrimary" style={styles.tick}>
                        ✓
                      </ThemedText>
                    </View>
                    <ThemedText style={styles.signedLabel}>Ký số và ghi nhật ký</ThemedText>
                  </View>

                  {/* `detail` is the agent's wording (Needs designer sign-off): AD-63 draws no result for the request. */}
                  <OperationStatus operation={operation} detail="Gửi duyệt xuất dataset CSU-2026" />
                  {requestId ? (
                    // Needs designer sign-off: agent's wording.
                    <ThemedText style={styles.sent}>{`Đã gửi duyệt · ${requestId}`}</ThemedText>
                  ) : null}
                  {draft.submitted && !requestId ? (
                    // Needs designer sign-off: agent's wording, shown when the request was sent earlier.
                    <ThemedText style={styles.sent}>Đã gửi duyệt</ThemedText>
                  ) : null}
                </ScrollView>

                <View style={[styles.actions, { paddingBottom: 8 + insets.bottom }]}>
                  <Button
                    shape="pill"
                    label="Gửi duyệt xuất"
                    disabled={!canSend}
                    loading={operation.phase === 'running'}
                    onPress={() => {
                      void send();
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
  // Design: padding 6 24 16, gap 14.
  content: {
    gap: 14,
    paddingTop: 6,
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  // Design: white card, 1 px border, radius 16, padding 14, gap 10.
  checks: {
    gap: 10,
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
  // Design: min height 52, radius 14, a 2 px purple border on a soft purple fill, gap 12.
  signed: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: Colors.primary,
    backgroundColor: Colors.primarySoft,
  },
  box: {
    width: 22,
    height: 22,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
  },
  tick: {
    fontSize: 13,
    lineHeight: 16,
    fontWeight: 700,
  },
  signedLabel: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  sent: {
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 600,
  },
  // Design: padding 12 24 8, transparent with no line (the design's colour mode; only its mono mode draws white and a line).
  actions: {
    paddingTop: 12,
    paddingHorizontal: 24,
  },
});

export default mockOnlyScreen(AdminDataExportScreen, 'Xuất dataset nghiên cứu');
