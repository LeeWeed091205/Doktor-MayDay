import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { useAdminResource } from '@/admin/logic/use-admin-resource';
import { listAnomalies, type AnomalyItem } from '@/admin/api/overview';
import { AnomalyRow } from '@/admin/components/anomaly-row';
import { AdminScreenHeader } from '@/admin/components/screen-header';
import { AdminEmptyState, AdminResourceView } from '@/admin/components/states';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';
import { mockOnlyScreen } from '@/admin/logic/mock-only';

type AnomalyTab = 'open' | 'handled';

/** AD-14 "Hoạt động bất thường": open alerts (default) and handled ones. */
function AdminAnomaliesScreen() {
  const router = useRouter();
  const resource = useAdminResource(listAnomalies);
  const [tab, setTab] = useState<AnomalyTab>('open');
  const list = resource.state.kind === 'ready' ? resource.state.data : undefined;

  /**
   * Where "Xem" of an alert leads, matched on the stable `item.id`: the audit event or screen that shows the alert.
   * ASSUMPTION [Inference]: the design draws no targets. The mock events evt-0742 (the lock of bs.minh) and evt-0214 (the
   * export of ncv.quang) are the audit lines of the first two alerts; the PII alert opens AD-52. The new-location login
   * has no audit event in the mock data, so its "Xem" stays inert.
   */
  function viewHandler(id: AnomalyItem['id']): (() => void) | undefined {
    switch (id) {
      case 'failed-login-bs-minh':
        return () => router.push({ pathname: '/admin/logs/event/[id]', params: { id: 'evt-0742' } });
      case 'export-ncv-quang':
        return () => router.push({ pathname: '/admin/logs/event/[id]', params: { id: 'evt-0214' } });
      case 'pii-after-hours-bs-hoa':
        return () => router.push('/admin/logs/pii');
      case 'new-location-tran-thu-ha':
        return undefined;
    }
  }

  return (
    <AuthBackground>
      <AdminScreenHeader
        title="Hoạt động bất thường"
        subtitle={list ? `${list.openCount} cảnh báo mở` : undefined}
        onBack={() => router.back()}
      />
      <ScrollView contentContainerStyle={styles.content}>
        {/* `errorTitle` is the agent's wording. The empty states are inside, per tab, so the tabs stay visible. */}
        <AdminResourceView resource={resource} emptyTitle="" errorTitle="Không tải được dữ liệu">
          {(data) => {
            const visible = data.items.filter((item) => item.state === tab);
            const options: { value: AnomalyTab; label: string }[] = [
              { value: 'open', label: `Mở · ${data.openCount}` },
              { value: 'handled', label: 'Đã xử lý' },
            ];

            return (
              <>
                {/* The design draws a grey rail with the chosen segment lifted on white, not the purple `FilterChip`. */}
                <View accessibilityRole="tablist" style={styles.rail}>
                  {options.map((option) => {
                    const selected = option.value === tab;
                    return (
                      <Pressable
                        key={option.value}
                        accessibilityRole="tab"
                        accessibilityLabel={option.label}
                        accessibilityState={{ selected }}
                        onPress={() => setTab(option.value)}
                        style={[styles.segment, selected && styles.segmentSelected]}>
                        <ThemedText
                          themeColor={selected ? 'text' : 'inkSecondary'}
                          numberOfLines={1}
                          style={[styles.segmentLabel, { fontWeight: selected ? 600 : 500 }]}>
                          {option.label}
                        </ThemedText>
                      </Pressable>
                    );
                  })}
                </View>

                {visible.length === 0 ? (
                  // Needs designer sign-off: AD-14 draws no empty list. Both titles are the agent's wording.
                  <AdminEmptyState title={tab === 'handled' ? 'Chưa có cảnh báo đã xử lý' : 'Không có cảnh báo mở'} />
                ) : (
                  visible.map((item) => <AnomalyRow key={item.id} item={item} onView={viewHandler(item.id)} />)
                )}
              </>
            );
          }}
        </AdminResourceView>
      </ScrollView>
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
  rail: {
    flexDirection: 'row',
    gap: 4,
    padding: 4,
    borderRadius: 14,
    backgroundColor: Colors.fillTertiary,
  },
  segment: {
    flex: 1,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
  },
  segmentSelected: {
    backgroundColor: Colors.background,
    // Design: 0 1px 3px rgba(0,0,0,.08).
    shadowColor: Colors.text,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 1,
  },
  segmentLabel: {
    fontSize: 14,
    lineHeight: 22,
  },
});

export default mockOnlyScreen(AdminAnomaliesScreen, 'Hoạt động bất thường');
