import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { cancelExportRequest, excludeFlaggedRecordsAndRescan, getExportBlock } from '@/admin/api/export';
import { OperationStatus } from '@/admin/components/operation-status';
import { PiiFindingRow } from '@/admin/components/pii-finding-row';
import { AdminScreenHeader } from '@/admin/components/screen-header';
import { AdminResourceView } from '@/admin/components/states';
import { useAdminOperation } from '@/admin/logic/use-admin-operation';
import { useAdminResource } from '@/admin/logic/use-admin-resource';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { Colors } from '@/shared/constants/theme';
import { Routes } from '@/routes';
import { mockOnlyScreen } from '@/admin/logic/mock-only';

/**
 * AD-64 "Chặn do phát hiện PII": the export was blocked. Lists where PII was found; "Loại n hồ sơ và kiểm tra lại" drops the
 * flagged records and goes back to AD-63; "Huỷ yêu cầu xuất" logs the cancel and leaves.
 * ASSUMPTION: its own route (REQUIREMENTS call it a state of AD-63, but the body is a different screen). Needs designer sign-off.
 */
function AdminDataExportBlockedScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const resource = useAdminResource(getExportBlock);

  const rescan = useAdminOperation(excludeFlaggedRecordsAndRescan);
  const cancel = useAdminOperation(cancelExportRequest);
  const busy = rescan.phase === 'running' || cancel.phase === 'running';

  async function handleRescan() {
    if (await rescan.run()) {
      router.replace(Routes.admin.dataExport());
    }
  }

  async function handleCancel() {
    if (await cancel.run()) {
      router.replace(Routes.admin.config());
    }
  }

  return (
    <AuthBackground>
      <AdminScreenHeader title="Xuất dataset nghiên cứu" subtitle="Bước 2/3 · Kiểm tra Zero-PII" onBack={() => router.back()} />
      <AdminResourceView
        resource={resource}
        isEmpty={(block) => block.findings.length === 0}
        // Needs designer sign-off: both titles are the agent's wording.
        emptyTitle="Không có phát hiện PII"
        errorTitle="Không tải được kết quả kiểm tra">
        {(block) => (
          <>
            <ScrollView contentContainerStyle={styles.content}>
              <View accessibilityRole="alert" style={styles.banner}>
                <View style={styles.circle} />
                <ThemedText themeColor="onPrimary" style={styles.bannerTag}>
                  ĐÃ CHẶN XUẤT
                </ThemedText>
                <ThemedText themeColor="onPrimary" style={styles.bannerTitle}>
                  Phát hiện thông tin định danh trong dữ liệu
                </ThemedText>
                {/* Said only when a notice for the Auditor really exists: otherwise the sentence would be untrue. */}
                {block.auditorNotified ? (
                  <ThemedText themeColor="onPrimary" style={styles.bannerBody}>
                    Sự kiện đã ghi vào nhật ký và báo cho Auditor.
                  </ThemedText>
                ) : null}
              </View>

              <View style={styles.findings}>
                <ThemedText accessibilityRole="header" style={styles.cardTitle}>
                  Vị trí phát hiện
                </ThemedText>
                {block.findings.map((finding) => (
                  <PiiFindingRow key={finding.id} finding={finding} />
                ))}
              </View>

              {/* Needs designer sign-off: the `detail` lines are the agent's wording. */}
              <OperationStatus operation={rescan} detail="Loại hồ sơ có PII và kiểm tra lại" />
              <OperationStatus operation={cancel} detail="Huỷ yêu cầu xuất" />
            </ScrollView>

            <View style={[styles.actions, { paddingBottom: 8 + insets.bottom }]}>
              <Button
                shape="pill"
                label={`Loại ${block.flaggedRecordCount} hồ sơ và kiểm tra lại`}
                disabled={busy}
                loading={rescan.phase === 'running'}
                onPress={() => {
                  void handleRescan();
                }}
              />
              <Button
                shape="pill"
                variant="secondary"
                label="Huỷ yêu cầu xuất"
                disabled={busy}
                loading={cancel.phase === 'running'}
                onPress={() => {
                  void handleCancel();
                }}
              />
            </View>
          </>
        )}
      </AdminResourceView>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  // Design: padding 6 24 16, gap 14.
  content: {
    gap: 14,
    paddingTop: 6,
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  // Design: a red block, radius 24, padding 20, gap 8, a faint white circle in the top right corner.
  banner: {
    gap: 8,
    padding: 20,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: Colors.error,
  },
  circle: {
    position: 'absolute',
    right: -36,
    top: -36,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  bannerTag: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 600,
    letterSpacing: 0.8,
  },
  bannerTitle: {
    fontSize: 21,
    lineHeight: 28,
    fontWeight: 700,
  },
  bannerBody: {
    fontSize: 14,
    lineHeight: 21,
  },
  // Design: white card, 1 px border, radius 16, padding 14, gap 6.
  findings: {
    gap: 6,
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
  // Design: padding 12 24 8, gap 8, transparent with no line (the design's colour mode; only its mono mode draws white and a line).
  actions: {
    gap: 8,
    paddingTop: 12,
    paddingHorizontal: 24,
  },
});

export default mockOnlyScreen(AdminDataExportBlockedScreen, 'Xuất dataset nghiên cứu');
