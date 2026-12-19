import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { createComplianceReportDraft, listComplianceReports } from '@/admin/api/export';
import { OperationStatus } from '@/admin/components/operation-status';
import { ReportRow } from '@/admin/components/report-row';
import { AdminScreenHeader } from '@/admin/components/screen-header';
import { AdminResourceView } from '@/admin/components/states';
import { useAdminOperation } from '@/admin/logic/use-admin-operation';
import { useAdminResource } from '@/admin/logic/use-admin-resource';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { Colors } from '@/shared/constants/theme';
import { mockOnlyScreen } from '@/admin/logic/mock-only';

/**
 * AD-66 "Báo cáo định kỳ": the compliance reports with their state in words. The rows are not pressable (the SPEC has no
 * report viewer, ASSUMPTION). "Tạo báo cáo mới" adds a draft.
 */
function AdminComplianceReportsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const resource = useAdminResource(listComplianceReports);
  const { reload } = resource;
  const create = useAdminOperation(createComplianceReportDraft);

  async function handleCreate() {
    if (await create.run()) {
      reload();
    }
  }

  return (
    <AuthBackground>
      <AdminScreenHeader title="Báo cáo định kỳ" onBack={() => router.back()} />
      <AdminResourceView
        resource={resource}
        isEmpty={(data) => data.items.length === 0}
        // Needs designer sign-off: both titles are the agent's wording.
        emptyTitle="Chưa có báo cáo"
        errorTitle="Không tải được báo cáo">
        {(data) => (
          <ScrollView contentContainerStyle={styles.content}>
            {data.items.map((item) => (
              <ReportRow key={item.id} item={item} />
            ))}
            <View style={styles.info}>
              <AntIcon name="InfoCircleFilled" size={16} color={Colors.primary} />
              <ThemedText style={styles.infoText}>Theo mẫu quy định; thời hạn lưu theo luật hiện hành.</ThemedText>
            </View>
            {/* Needs designer sign-off: `detail` is the agent's wording. */}
            <OperationStatus operation={create} detail="Tạo báo cáo mới" />
          </ScrollView>
        )}
      </AdminResourceView>
      <View style={[styles.actions, { paddingBottom: 8 + insets.bottom }]}>
        <Button
          shape="pill"
          label="Tạo báo cáo mới"
          disabled={create.phase === 'running'}
          loading={create.phase === 'running'}
          onPress={() => {
            void handleCreate();
          }}
        />
      </View>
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
  // Design: gap 10, padding 12 14, radius 14, soft purple fill, 13 px text.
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
  actions: {
    paddingTop: 12,
    paddingHorizontal: 24,
  },
});

export default mockOnlyScreen(AdminComplianceReportsScreen, 'Báo cáo định kỳ');
