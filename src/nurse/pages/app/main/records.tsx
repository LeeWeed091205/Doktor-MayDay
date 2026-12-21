import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { recordCode } from '@/doctor/api/medical-records';
import { RecordStatusTag } from '@/doctor/components/medical-record/record-status-tag';
import { listRecords } from '@/nurse/api/records';
import { useAdminResource } from '@/admin/logic/use-admin-resource';
import { AdminResourceView } from '@/admin/components/states';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { RecordListCard } from '@/shared/components/flat-records/record-list-card';
import { RecordTypeTag, recordTone } from '@/shared/components/flat-records/record-tags';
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
        {resource.state.kind === 'ready' && resource.state.data.total !== undefined ? (
          <ThemedText themeColor="inkTertiary" style={styles.count}>
            {resource.state.data.total} hồ sơ
          </ThemedText>
        ) : null}
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <AdminResourceView
          resource={resource}
          isEmpty={(page) => page.items.length === 0}
          emptyTitle="Chưa có bệnh án nào"
          errorTitle="Không tải được danh sách bệnh án">
          {(page) =>
            page.items.map((record) => {
              const tone = recordTone(record.type);
              return (
                <RecordListCard
                  key={record.id}
                  patientName={record.patientName || `Bệnh nhân ${record.patientId}`}
                  initials={(record.patientName || '?').trim().split(/\s+/).slice(-2).map((word) => word[0]).join('').toUpperCase()}
                  tone={tone}
                  tags={<RecordTypeTag type={record.type} tone={tone} fontSize={13} />}
                  status={<RecordStatusTag status={record.status} />}
                  recordCode={recordCode(record.id)}
                  patientCode={`Mã BN ${record.patientId}`}
                  onPress={() => router.push(Routes.nurse.record(record.id))}
                />
              );
            })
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
  // Room above each card for the folders that poke 30 px out of its top.
  content: { gap: 42, paddingTop: 40, paddingHorizontal: 24, paddingBottom: 24 },
});
