import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getHisConnection } from '@/admin/api/his';
import { AdminMenuRow } from '@/admin/components/admin-menu-row';
import { DetailCard, DetailField } from '@/admin/components/detail-field';
import { MappingRow } from '@/admin/components/mapping-row';
import { AdminScreenHeader } from '@/admin/components/screen-header';
import { AdminResourceView } from '@/admin/components/states';
import { useAdminResource } from '@/admin/logic/use-admin-resource';
import { AiAssistantIllustration } from '@/shared/components/attachments/illustrations/ai-assistant';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { Colors } from '@/shared/constants/theme';
import { Routes } from '@/routes';
import { mockOnlyScreen } from '@/admin/logic/mock-only';

/**
 * AD-60 "Cấu hình kết nối": the state of the HIS link, its settings and the field mappings. "Bảng ánh xạ UUID ↔ PII" is only for
 * the Auditor: an admin who taps it lands on AD-02. The two other mappings have no detail screen in the design, so they are
 * plain rows (ASSUMPTION).
 */
function AdminHisConnectionScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const resource = useAdminResource(getHisConnection);

  return (
    <AuthBackground>
      <AdminScreenHeader
        title="Kết nối HIS"
        subtitle={resource.state.kind === 'ready' ? resource.state.data.intervalLabel : undefined}
        illustration={<AiAssistantIllustration size={66} />}
        onBack={() => router.back()}
      />
      <ScrollView contentContainerStyle={styles.content}>
        {/* Needs designer sign-off: "Không tải được kết nối HIS" is the agent's wording. */}
        <AdminResourceView resource={resource} emptyTitle="" errorTitle="Không tải được kết nối HIS">
          {(connection) => (
            <>
              {/* Design: a teal card with an orange circle at the top right; the status is in words. */}
              <View style={styles.status}>
                <View style={styles.statusCircle} />
                <ThemedText style={styles.statusLabel}>Trạng thái</ThemedText>
                <ThemedText accessibilityLiveRegion="polite" style={styles.statusValue}>
                  {connection.statusLabel}
                </ThemedText>
                <ThemedText style={styles.statusLabel}>{connection.lastSyncLabel}</ThemedText>
              </View>

              <DetailCard>
                <DetailField label="Máy chủ" value={connection.server} />
                <DetailField label="Chuẩn" value={connection.standard} />
                <DetailField label="Khoá chính" value={connection.primaryKey} />
                <DetailField label="Chứng chỉ" value={connection.certificateLabel} />
              </DetailCard>

              <View>
                <ThemedText accessibilityRole="header" themeColor="inkTertiary" style={styles.group}>
                  ÁNH XẠ TRƯỜNG
                </ThemedText>
                {connection.mappings.map((mapping) => (
                  <MappingRow
                    key={mapping.id}
                    icon={mapping.icon}
                    title={mapping.title}
                    subtitle={mapping.subtitle}
                    // ASSUMPTION [Inference]: the signed-in admin is not an Auditor, so the restricted row leads to AD-02. The
                    // other two rows have no screen in the design and do nothing.
                    onPress={mapping.restricted ? () => router.push(Routes.admin.noPermission) : undefined}
                  />
                ))}
              </View>

              {/* Needs designer sign-off: a second way into AD-62 at the end of this screen is the agent's addition. */}
              <AdminMenuRow icon="HistoryOutlined" label="Log đồng bộ & xung đột" onPress={() => router.push(Routes.admin.hisLog())} />
            </>
          )}
        </AdminResourceView>
      </ScrollView>
      <View style={[styles.actionBar, { paddingBottom: 8 + insets.bottom }]}>
        <Button label="Đồng bộ thủ công" shape="pill" onPress={() => router.push(Routes.admin.hisSync())} />
      </View>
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
  status: {
    gap: 6,
    padding: 18,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: Colors.tagCyanText,
  },
  statusCircle: {
    position: 'absolute',
    right: -44,
    top: -44,
    width: 160,
    height: 160,
    borderRadius: 80,
    opacity: 0.9,
    backgroundColor: Colors.accent,
  },
  statusLabel: {
    fontSize: 13,
    lineHeight: 20,
    color: Colors.onPrimary,
    opacity: 0.9,
  },
  statusValue: {
    fontSize: 20,
    lineHeight: 28,
    fontWeight: 600,
    color: Colors.onPrimary,
  },
  group: {
    fontSize: 12,
    fontWeight: 600,
    letterSpacing: 0.8,
  },
  actionBar: {
    paddingTop: 12,
    paddingHorizontal: 24,
  },
});

export default mockOnlyScreen(AdminHisConnectionScreen, 'Kết nối HIS');
