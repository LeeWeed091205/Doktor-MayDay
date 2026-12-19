import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import { formatInt } from '@/admin/logic/format';
import { useAdminResource } from '@/admin/logic/use-admin-resource';
import { getSafety24h } from '@/admin/api/overview';
import { LevelTag } from '@/admin/components/level-tag';
import { AdminScreenHeader } from '@/admin/components/screen-header';
import { StatTile } from '@/admin/components/stat-tile';
import { AdminResourceView } from '@/admin/components/states';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { FirstAidKitIllustration } from '@/patient/components/illustrations/first-aid-kit';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';
import { mockOnlyScreen } from '@/admin/logic/mock-only';

/** AD-12 "An toàn 24 giờ": alert counts by level and the latest alerts. Patients show as a shortened patient_uuid only. */
function AdminSafetyScreen() {
  const router = useRouter();
  const resource = useAdminResource(getSafety24h);
  const safety = resource.state.kind === 'ready' ? resource.state.data : undefined;

  return (
    <AuthBackground>
      <AdminScreenHeader
        title="An toàn 24 giờ"
        subtitle={safety ? `Cập nhật ${safety.updatedAt}` : undefined}
        illustration={<FirstAidKitIllustration size={66} />}
        onBack={() => router.back()}
      />
      <ScrollView contentContainerStyle={styles.content}>
        {/* ASSUMPTION: with no alert at all the empty state replaces the counts and the list. The wording is the agent's
            (Needs designer sign-off): AD-12 draws no empty state. */}
        <AdminResourceView
          resource={resource}
          isEmpty={(data) => data.items.length === 0}
          emptyTitle="Không có cảnh báo an toàn"
          errorTitle="Không tải được dữ liệu">
          {(data) => (
            <>
              <View style={styles.tiles}>
                <StatTile tone="red" label="CRITICAL" value={formatInt(data.counts.CRITICAL)} />
                <StatTile tone="orange" label="RED" value={formatInt(data.counts.RED)} />
                <StatTile tone="yellow" label="EARLY" value={formatInt(data.counts.EARLY)} />
              </View>

              <View>
                {data.items.map((item) => (
                  <View key={item.id} accessible style={styles.alert}>
                    <View style={styles.alertHead}>
                      <LevelTag level={item.level} />
                      <ThemedText numberOfLines={1} style={styles.alertTitle}>
                        {`${item.title} · ${item.patientRef}`}
                      </ThemedText>
                    </View>
                    <ThemedText
                      themeColor={item.urgent ? 'error' : 'inkTertiary'}
                      style={[styles.alertStatus, item.urgent && styles.alertStatusUrgent]}>
                      {item.statusLine}
                    </ThemedText>
                  </View>
                ))}
              </View>

              <View style={styles.note}>
                <View style={styles.noteIcon}>
                  <AntIcon name="LockOutlined" size={16} color={Colors.primary} />
                </View>
                <ThemedText style={styles.noteText}>
                  Bệnh nhân hiển thị bằng patient_uuid. SLA nhận cảnh báo CRITICAL dưới 15 phút.
                </ThemedText>
              </View>
            </>
          )}
        </AdminResourceView>
      </ScrollView>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 14,
    paddingTop: 6,
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  tiles: {
    flexDirection: 'row',
    gap: 8,
  },
  // Design: rows of 12 px padding, a hairline under each.
  alert: {
    gap: 6,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSecondary,
  },
  alertHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  alertTitle: {
    flex: 1,
    minWidth: 0,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 500,
  },
  alertStatus: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 400,
  },
  alertStatusUrgent: {
    fontWeight: 600,
  },
  note: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: Colors.primarySoft,
  },
  noteIcon: {
    paddingTop: 2,
  },
  noteText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 400,
  },
});

export default mockOnlyScreen(AdminSafetyScreen, 'An toàn 24 giờ');
