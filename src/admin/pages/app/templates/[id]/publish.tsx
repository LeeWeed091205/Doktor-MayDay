import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getPublishFlow, getTemplateDetail, promoteToProduction, revertToDraft } from '@/admin/api/templates';
import { BreakingConfirmSheet } from '@/admin/components/breaking-confirm-sheet';
import { OperationStatus } from '@/admin/components/operation-status';
import { PublishStepper } from '@/admin/components/publish-stepper';
import { AdminReasonSheet } from '@/admin/components/reason-sheet';
import { AdminScreenHeader } from '@/admin/components/screen-header';
import { AdminResourceView } from '@/admin/components/states';
import { useAdminOperation } from '@/admin/logic/use-admin-operation';
import { useAdminResource } from '@/admin/logic/use-admin-resource';
import { Routes } from '@/routes';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { Colors, Radius } from '@/shared/constants/theme';
import { mockOnlyScreen } from '@/admin/logic/mock-only';

type Sheet = 'none' | 'breaking' | 'reason' | 'revert';

/**
 * AD-33 "Quy trình xuất bản" and its second confirmation AD-34 (`BreakingConfirmSheet`, no route of its own). Pressing
 * "Chuyển lên Production" is the first confirmation; with a breaking change the second one asks for a reason and the version
 * typed again, without one a reason sheet is used (every publish needs a reason). Nothing here removes a template or a record.
 *
 * Not drawn (outside the phone frame in the design): "Hồ sơ cũ giữ nguyên version đã tạo; chỉ hồ sơ mới dùng v2.2."
 *
 * ASSUMPTION [Inference]: the line "6 thay đổi" opens the compare screen (AD-35); the SPEC draws no entry to it. Needs designer
 * sign-off, as do "Không tải được quy trình xuất bản", "Xuất bản v2.2?" and "Quay về bản nháp v2.2?" (agent's wording).
 */
function AdminPublishScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const load = useCallback(() => getPublishFlow(id), [id]);
  const resource = useAdminResource(load);
  const flow = resource.state.kind === 'ready' ? resource.state.data : undefined;
  const [sheet, setSheet] = useState<Sheet>('none');
  const reasonRef = useRef('');
  const typedRef = useRef('');
  const [lastKind, setLastKind] = useState<'publish' | 'revert'>('publish');

  const publish = useAdminOperation(() => promoteToProduction(id, { reason: reasonRef.current, typedVersion: typedRef.current }));
  const revert = useAdminOperation(() => revertToDraft(id, reasonRef.current));
  const running = publish.phase === 'running' || revert.phase === 'running';

  async function runPublish() {
    setLastKind('publish');
    revert.reset();
    setSheet('none');
    if (await publish.run()) {
      resource.reload();
    }
  }

  async function runRevert() {
    setLastKind('revert');
    publish.reset();
    setSheet('none');
    if (await revert.run()) {
      resource.reload();
    }
  }

  async function openCompare() {
    // `from` is the version in use (read from the detail); "v2.1" is only the default of the mock data.
    let from = 'v2.1';
    try {
      const detail = await getTemplateDetail(id);
      from = detail.current?.version ?? from;
    } catch {
      // Keep the default: the compare screen shows its own error when the pair has no data.
    }
    router.push(Routes.admin.templateCompare(id, from, flow?.version ?? 'v2.2'));
  }

  const version = flow?.version ?? '';
  const finished = flow?.stage === 'production';

  return (
    <AuthBackground>
      <AdminScreenHeader title={flow ? `Xuất bản ${version}` : 'Xuất bản'} subtitle={flow?.templateName} onBack={() => router.back()} />

      <ScrollView contentContainerStyle={styles.content}>
        <AdminResourceView resource={resource} emptyTitle="Không có bản nháp" errorTitle="Không tải được quy trình xuất bản">
          {(data) => (
            <>
              <PublishStepper
                stage={data.stage}
                draftNote={data.draftNote}
                stagingNote={data.stagingNote}
                productionNote={data.productionNote}
              />

              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${data.changeCount} thay đổi, xem so sánh`}
                onPress={() => {
                  void openCompare();
                }}
                style={styles.changesLink}>
                <ThemedText themeColor="primary" style={styles.changesText}>
                  {`${data.changeCount} thay đổi`}
                </ThemedText>
                <ThemedText themeColor="primary" style={styles.changesArrow}>
                  ›
                </ThemedText>
              </Pressable>

              <View style={styles.card}>
                <ThemedText style={styles.cardTitle}>Kiểm thử staging</ThemedText>
                <View style={styles.testRow}>
                  <ThemedText style={styles.testText}>Hồ sơ mẫu chạy đúng</ThemedText>
                  <ThemedText themeColor="success" style={styles.testCount}>
                    {`${data.test.passed} / ${data.test.total}`}
                  </ThemedText>
                </View>
                <View style={styles.track}>
                  <View style={[styles.fill, { width: `${(data.test.passed / data.test.total) * 100}%` }]} />
                </View>
                {data.test.failureLine ? (
                  <View style={styles.failure}>
                    <AntIcon name="CloseCircleFilled" size={14} color={Colors.error} />
                    <ThemedText themeColor="error" style={styles.failureText}>
                      {data.test.failureLine}
                    </ThemedText>
                  </View>
                ) : null}
              </View>

              {data.breaking ? (
                <View style={styles.warning}>
                  <View style={styles.warningIcon}>
                    <AntIcon name="ExclamationCircleFilled" size={16} color={Colors.warning} />
                  </View>
                  <ThemedText style={styles.warningText}>
                    {`Có ${data.breaking.count} thay đổi breaking: đổi kiểu dữ liệu trường đang có giá trị. Cần xác nhận 2 lần và kế hoạch rollback.`}
                  </ThemedText>
                </View>
              ) : null}

              <OperationStatus
                operation={lastKind === 'publish' ? publish : revert}
                detail={lastKind === 'publish' ? `Xuất bản ${version}` : `Quay về bản nháp ${version}`}
              />
            </>
          )}
        </AdminResourceView>
      </ScrollView>

      {flow && !finished ? (
        <View style={[styles.footer, { paddingBottom: 8 + insets.bottom }]}>
          <Button
            label="Chuyển lên Production"
            shape="pill"
            disabled={running}
            onPress={() => setSheet(flow.breaking ? 'breaking' : 'reason')}
          />
          <Button label="Quay về bản nháp" variant="secondary" shape="pill" disabled={running} onPress={() => setSheet('revert')} />
        </View>
      ) : null}

      {flow?.breaking ? (
        <BreakingConfirmSheet
          visible={sheet === 'breaking'}
          version={version}
          breaking={flow.breaking}
          busy={running}
          onConfirm={({ reason, typedVersion }) => {
            reasonRef.current = reason;
            typedRef.current = typedVersion;
            void runPublish();
          }}
          onCancel={() => setSheet('none')}
        />
      ) : null}
      <AdminReasonSheet
        visible={sheet === 'reason'}
        title={`Xuất bản ${version}?`}
        confirmLabel={`Xuất bản ${version}`}
        busy={running}
        onConfirm={(reason) => {
          reasonRef.current = reason;
          // Without a breaking change nothing needs to be typed again.
          typedRef.current = version;
          void runPublish();
        }}
        onCancel={() => setSheet('none')}
      />
      <AdminReasonSheet
        visible={sheet === 'revert'}
        title={`Quay về bản nháp ${version}?`}
        confirmLabel="Quay về bản nháp"
        busy={running}
        onConfirm={(reason) => {
          reasonRef.current = reason;
          void runRevert();
        }}
        onCancel={() => setSheet('none')}
      />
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
  changesLink: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  changesText: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 600,
  },
  changesArrow: {
    fontSize: 20,
    lineHeight: 20,
  },
  // Design: white, radius 16, 1 px light border, padding 14, gap 10.
  card: {
    gap: 10,
    padding: 14,
    borderRadius: Radius.card,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
  },
  cardTitle: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  testRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  testText: {
    fontSize: 13,
    lineHeight: 20,
  },
  testCount: {
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 600,
  },
  // Design: 8 px bar, radius 4, green fill.
  track: {
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.fillTertiary,
  },
  fill: {
    height: '100%',
    borderRadius: 4,
    backgroundColor: Colors.chartGreen,
  },
  failure: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  failureText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 20,
  },
  // Design: white card, radius 16, orange border, a 34 px soft orange tile for the icon.
  warning: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: Radius.card,
    borderWidth: 1,
    borderColor: Colors.warningBorder,
    backgroundColor: Colors.background,
  },
  warningIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.warningSoft,
  },
  warningText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 20,
  },
  // Design: padding 12 24 8, transparent with no line (the design's colour mode; only its mono mode draws white and a line), gap 8.
  footer: {
    gap: 8,
    paddingTop: 12,
    paddingHorizontal: 24,
  },
});

export default mockOnlyScreen(AdminPublishScreen, 'Xuất bản template');
