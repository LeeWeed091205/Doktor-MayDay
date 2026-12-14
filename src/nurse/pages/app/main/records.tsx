import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { listRecords } from '@/nurse/api/records';
import { recordStatusTone, recordTypeLabel } from '@/nurse/logic/labels';
import { useAdminResource } from '@/admin/logic/use-admin-resource';
import { AdminResourceView } from '@/admin/components/states';
import { StatusTag, UserRow } from '@/admin/components/user-row';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { ThemedText } from '@/shared/components/themed-text';
import { Routes } from '@/routes';

/**
 * Nurse tab "Bệnh án": the records the backend lists (`GET /medical-records`, first page). The layout follows the user list of
 * the admin app (AD-20): a title, then rows with an avatar, the name, the type and a status tag. No design exists for the nurse
 * app yet, so this and the screens behind it are generated from the existing ones and need designer sign-off.
 */
export default function NurseRecordsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const resource = useAdminResource(() => listRecords(1));

  return (
    <AuthBackground>
      <View style={[styles.header, { marginTop: insets.top }]}>
        <ThemedText accessibilityRole="header" numberOfLines={1} style={styles.title}>
          Bệnh án
        </ThemedText>
        {resource.state.kind === 'ready' ? (
          <ThemedText themeColor="inkTertiary" style={styles.count}>
            {resource.state.data.totalElements} hồ sơ
          </ThemedText>
        ) : null}
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <AdminResourceView
          resource={resource}
          isEmpty={(page) => page.content.length === 0}
          emptyTitle="Chưa có bệnh án nào"
          errorTitle="Không tải được danh sách bệnh án">
          {(page) =>
            page.content.map((record) => (
              <UserRow
                key={record.record_id}
                avatarInitials={(record.full_name ?? '?').trim().split(/\s+/).slice(-2).map((word) => word[0]).join('').toUpperCase()}
                avatarTone="primary"
                title={record.full_name ?? `Bệnh nhân ${record.patient_id}`}
                subtitle={`Hồ sơ ${record.record_id} · ${recordTypeLabel(record.record_type)}`}
                trailing={<StatusTag label={record.status} tone={recordStatusTone(record.status)} />}
                onPress={() => router.push(Routes.nurse.record(String(record.record_id)))}
              />
            ))
          }
        </AdminResourceView>
      </ScrollView>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', paddingHorizontal: 24, paddingTop: 12, paddingBottom: 8 },
  title: { fontSize: 24, lineHeight: 32, fontWeight: 600 },
  count: { fontSize: 13, lineHeight: 20 },
  content: { gap: 4, paddingHorizontal: 24, paddingBottom: 16 },
});
