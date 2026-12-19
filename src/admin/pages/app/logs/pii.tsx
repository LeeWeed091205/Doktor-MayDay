import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAdminOperation } from '@/admin/logic/use-admin-operation';
import { useAdminResource } from '@/admin/logic/use-admin-resource';
import { flagPiiAccess, listPiiAccess, type PiiAccess } from '@/admin/api/audit';
import { MONO_FONT } from '@/admin/components/detail-field';
import { OperationStatus } from '@/admin/components/operation-status';
import { AdminScreenHeader } from '@/admin/components/screen-header';
import { AdminResourceView } from '@/admin/components/states';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { Colors } from '@/shared/constants/theme';
import { mockOnlyScreen } from '@/admin/logic/mock-only';

type PiiTab = 'all' | 'afterHours' | 'noPurpose';

function filterAccesses(items: PiiAccess[], tab: PiiTab): PiiAccess[] {
  if (tab === 'afterHours') {
    return items.filter((item) => item.afterHours);
  }
  if (tab === 'noPurpose') {
    return items.filter((item) => item.purpose === null);
  }
  return items;
}

/** AD-52 "Truy cập PII": who opened which patient's data, when and why. Patients show only as a shortened patient_uuid. */
function AdminLogsPiiScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const resource = useAdminResource(listPiiAccess);
  const flag = useAdminOperation(flagPiiAccess);
  const [tab, setTab] = useState<PiiTab>('all');
  const list = resource.state.kind === 'ready' ? resource.state.data : undefined;

  return (
    <AuthBackground>
      <AdminScreenHeader
        title="Truy cập PII"
        subtitle={list ? `${list.rangeLabel} · ${list.total} lượt` : undefined}
        onBack={() => router.back()}
      />
      <ScrollView contentContainerStyle={styles.content}>
        {/* Needs designer sign-off: AD-52 draws no empty or error state; both titles are the agent's wording. */}
        <AdminResourceView
          resource={resource}
          isEmpty={(data) => data.items.length === 0}
          emptyTitle="Chưa có lượt truy cập PII"
          errorTitle="Không tải được lượt truy cập">
          {(data) => {
            const options: { value: PiiTab; label: string }[] = [
              { value: 'all', label: 'Tất cả' },
              { value: 'afterHours', label: `Ngoài giờ · ${data.afterHoursCount}` },
              { value: 'noPurpose', label: 'Không lý do' },
            ];
            const visible = filterAccesses(data.items, tab);

            return (
              <>
                {/* The design draws a grey rail with the chosen segment lifted on white, as AD-14 does. */}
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

                {visible.map((item) => (
                  <View
                    key={item.id}
                    accessible
                    accessibilityLabel={`${item.viewer}, ${item.patientRef}, ${item.time}, mục đích: ${item.purpose ?? 'không ghi'}`}
                    style={styles.access}>
                    <View style={styles.accessHead}>
                      <ThemedText style={styles.viewer}>{item.viewer}</ThemedText>
                      <ThemedText themeColor="inkSecondary" style={styles.patient}>
                        {item.patientRef}
                      </ThemedText>
                      <ThemedText themeColor="inkTertiary" style={styles.time}>
                        {item.time}
                      </ThemedText>
                    </View>
                    {/* A missing purpose is red and bold, as in the design; the words say it too. */}
                    <ThemedText
                      themeColor={item.purpose === null ? 'error' : 'inkSecondary'}
                      style={[styles.purpose, { fontWeight: item.purpose === null ? 600 : 400 }]}>
                      {`Mục đích: ${item.purpose ?? '(không ghi)'}`}
                    </ThemedText>
                  </View>
                ))}

                <View style={styles.note}>
                  <View style={styles.noteIcon}>
                    <AntIcon name="EyeOutlined" size={16} color={Colors.primary} />
                  </View>
                  <ThemedText style={styles.noteText}>Lưu viewer_id, patient_uuid, thời điểm, mục đích cho mọi lượt mở PII.</ThemedText>
                </View>
              </>
            );
          }}
        </AdminResourceView>

        {/* `detail` is the agent's wording: AD-52 draws no result for flagging. */}
        <OperationStatus operation={flag} detail="Gắn cờ truy cập PII" />
      </ScrollView>

      <View style={[styles.actions, { paddingBottom: 8 + insets.bottom }]}>
        <Button
          shape="pill"
          label="Gắn cờ để xem xét"
          loading={flag.phase === 'running'}
          onPress={() => {
            void flag.run();
          }}
        />
        {/* ASSUMPTION: "Xuất danh sách" opens AD-54, the only export screen; AD-52 draws no other target. */}
        <Button shape="pill" variant="secondary" label="Xuất danh sách" onPress={() => router.push('/admin/logs/export')} />
      </View>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  // Design: padding 6 24 16, gap 10.
  content: {
    gap: 10,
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
  access: {
    gap: 4,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSecondary,
  },
  accessHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  viewer: {
    fontSize: 14,
    lineHeight: 22,
    fontWeight: 600,
  },
  patient: {
    flex: 1,
    fontFamily: MONO_FONT,
    fontSize: 13,
    lineHeight: 20,
    fontWeight: 400,
  },
  time: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: 400,
    fontVariant: ['tabular-nums'],
  },
  purpose: {
    fontSize: 13,
    lineHeight: 20,
  },
  // Design: padding 12 14, radius 14, purple soft fill, gap 10.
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
  // Design: padding 12 24 8, transparent with no line (the design's colour mode; only its mono mode draws white and a line), gap 8.
  actions: {
    gap: 8,
    paddingTop: 12,
    paddingHorizontal: 24,
  },
});

export default mockOnlyScreen(AdminLogsPiiScreen, 'Truy cập PII');
