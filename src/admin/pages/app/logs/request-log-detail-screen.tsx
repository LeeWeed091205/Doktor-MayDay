import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { getRequestLog } from '@/admin/api/backend/request-logs';
import { DetailCard, DetailField, MONO_FONT } from '@/admin/components/detail-field';
import { EventDetailIllustration } from '@/admin/components/illustrations/event-detail';
import { logActor, logMoment, RequestMethodTag } from '@/admin/components/request-log-row';
import { AdminScreenHeader } from '@/admin/components/screen-header';
import { AdminResourceView } from '@/admin/components/states';
import { useAdminResource } from '@/admin/logic/use-admin-resource';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors, Radius } from '@/shared/constants/theme';

/** A block of raw text (a body, the stack trace), in a monospace font so JSON and traces keep their shape. */
function RawBlock({ title, text }: { title: string; text: string }) {
  return (
    <View style={styles.block}>
      <ThemedText accessibilityRole="header" style={styles.blockTitle}>
        {title}
      </ThemedText>
      <ThemedText selectable style={styles.raw}>
        {text}
      </ThemedText>
    </View>
  );
}

/**
 * The detail of one request of "Nhật ký hệ thống" (frame of AD-51): who sent it, when, the answer, then the headers, the two
 * bodies and the stack trace the backend kept, with sensitive values already masked by the backend. A log that expired
 * answers 404, and the backend's sentence says so.
 */
export function RequestLogDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const load = useCallback(() => getRequestLog(id), [id]);
  const resource = useAdminResource(load);

  return (
    <AuthBackground>
      <AdminScreenHeader
        title="Chi tiết request"
        subtitle={id}
        illustration={<EventDetailIllustration size={66} />}
        onBack={() => router.back()}
      />
      <ScrollView contentContainerStyle={styles.content}>
        <AdminResourceView resource={resource} emptyTitle="" errorTitle="Không tải được request">
          {(log) => (
            <>
              <View style={styles.head}>
                <RequestMethodTag method={log.method} />
                <ThemedText numberOfLines={3} style={styles.path}>
                  {log.query ? `${log.path}?${log.query}` : log.path}
                </ThemedText>
              </View>

              <DetailCard>
                <DetailField label="Người gửi" value={logActor(log)} />
                <DetailField label="Thời điểm" value={logMoment(log.timestamp)} />
                <DetailField label="UTC" value={log.timestamp} />
                {log.clientIp ? <DetailField label="IP" value={log.clientIp} /> : null}
                <DetailField
                  label="Kết quả"
                  value={
                    [log.status === null ? '' : `HTTP ${log.status}`, log.responseCode ? `mã ${log.responseCode}` : '']
                      .filter(Boolean)
                      .join(' · ') || '—'
                  }
                />
                {log.durationMs !== null ? <DetailField label="Thời gian xử lý" value={`${log.durationMs} ms`} /> : null}
                {log.errorType ? <DetailField label="Loại lỗi" value={log.errorType} /> : null}
                {log.errorMessage ? <DetailField label="Thông báo lỗi" value={log.errorMessage} /> : null}
              </DetailCard>

              {log.requestHeaders.length > 0 ? (
                <View style={styles.block}>
                  <ThemedText accessibilityRole="header" style={styles.blockTitle}>
                    Header gửi lên
                  </ThemedText>
                  {log.requestHeaders.map((header) => (
                    <DetailField key={header.name} label={header.name} value={header.value} />
                  ))}
                </View>
              ) : null}
              {log.requestBody ? (
                <RawBlock
                  title={`Nội dung gửi lên${log.requestContentType ? ` · ${log.requestContentType}` : ''}`}
                  text={log.requestBody}
                />
              ) : null}
              {log.responseBody ? (
                <RawBlock
                  title={`Nội dung trả về${log.responseContentType ? ` · ${log.responseContentType}` : ''}`}
                  text={log.responseBody}
                />
              ) : null}
              {log.stackTrace ? <RawBlock title="Stack trace" text={log.stackTrace} /> : null}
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
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  path: {
    flex: 1,
    minWidth: 0,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  block: {
    gap: 10,
    padding: 14,
    borderRadius: Radius.card,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
  },
  blockTitle: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  raw: {
    fontFamily: MONO_FONT,
    fontSize: 12,
    lineHeight: 18,
  },
});
