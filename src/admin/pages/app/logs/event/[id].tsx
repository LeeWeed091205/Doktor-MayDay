import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { useAdminResource } from '@/admin/logic/use-admin-resource';
import { getAuditEvent } from '@/admin/api/audit';
import { AuditActionTag } from '@/admin/components/audit-event-row';
import { ChangeRow, DetailCard, DetailField } from '@/admin/components/detail-field';
import { EventDetailIllustration } from '@/admin/components/illustrations/event-detail';
import { AdminScreenHeader } from '@/admin/components/screen-header';
import { AdminResourceView } from '@/admin/components/states';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors, Radius } from '@/shared/constants/theme';
import { mockOnlyScreen } from '@/admin/logic/mock-only';
import { RequestLogDetailScreen } from '@/admin/pages/app/logs/request-log-detail-screen';
import { getApiBaseUrl } from '@/shared/api/client';

/** AD-51 "Chi tiết sự kiện": who did it, when and from where, why, and what changed. */
function AdminLogEventScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const load = useCallback(() => getAuditEvent(id), [id]);
  const resource = useAdminResource(load);
  const event = resource.state.kind === 'ready' ? resource.state.data : undefined;

  return (
    <AuthBackground>
      <AdminScreenHeader
        title="Chi tiết sự kiện"
        subtitle={event?.displayId}
        illustration={<EventDetailIllustration size={66} />}
        onBack={() => router.back()}
      />
      <ScrollView contentContainerStyle={styles.content}>
        {/* Needs designer sign-off: AD-51 draws no load error; the title is the agent's wording. */}
        <AdminResourceView resource={resource} emptyTitle="" errorTitle="Không tải được sự kiện">
          {(data) => (
            <>
              <View style={styles.head}>
                <AuditActionTag action={data.action} />
                <ThemedText numberOfLines={2} style={styles.target}>
                  {data.target}
                </ThemedText>
              </View>

              <DetailCard>
                <DetailField label="Người thực hiện" value={data.actorLabel} />
                <DetailField label="Thời điểm" value={data.occurredAt} />
                <DetailField label="UTC" value={data.occurredAtUtc} />
                {data.ipDevice ? <DetailField label="IP · thiết bị" value={data.ipDevice} /> : null}
                {data.fields.map((field) => (
                  <DetailField key={field.label} label={field.label} value={field.value} />
                ))}
                {data.reason ? <DetailField label="Lý do" value={data.reason} /> : null}
              </DetailCard>

              {data.changes && data.changes.length > 0 ? (
                <View style={styles.changes}>
                  <ThemedText accessibilityRole="header" style={styles.changesTitle}>
                    Thay đổi
                  </ThemedText>
                  {data.changes.map((change) => (
                    <ChangeRow key={change.field} field={change.field} from={change.from} to={change.to} />
                  ))}
                </View>
              ) : null}
            </>
          )}
        </AdminResourceView>
      </ScrollView>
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
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  target: {
    flex: 1,
    minWidth: 0,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  // Design: white card, 1 px border, radius 16, padding 14, gap 12.
  changes: {
    gap: 12,
    padding: 14,
    borderRadius: Radius.card,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
  },
  changesTitle: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
});

const MockLogEventScreen = mockOnlyScreen(AdminLogEventScreen, 'Chi tiết sự kiện');

/** With the backend: one of its request logs. Without it: the audit mock of AD-51. */
export default function AdminLogEventRoute() {
  return getApiBaseUrl() ? <RequestLogDetailScreen /> : <MockLogEventScreen />;
}
