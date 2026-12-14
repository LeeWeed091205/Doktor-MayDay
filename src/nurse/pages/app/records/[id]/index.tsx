import { useLocalSearchParams, useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import { getRecord, listExams } from '@/nurse/api/records';
import { recordTypeLabel, text } from '@/nurse/logic/labels';
import { DetailField } from '@/admin/components/detail-field';
import { AdminScreenHeader } from '@/admin/components/screen-header';
import { AdminResourceView } from '@/admin/components/states';
import { UserRow } from '@/admin/components/user-row';
import { useAdminResource } from '@/admin/logic/use-admin-resource';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';
import { Routes } from '@/routes';

/** One record (`GET /medical-records/{id}`) and its visits (`GET /exams?record_id=`), as the account detail of the admin app (AD-21). */
export default function NurseRecordScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const record = useAdminResource(() => getRecord(id));
  const exams = useAdminResource(() => listExams(id));

  return (
    <AuthBackground>
      <AdminScreenHeader title="Chi tiết bệnh án" subtitle={`Hồ sơ ${id}`} onBack={() => router.back()} />
      <ScrollView contentContainerStyle={styles.content}>
        <AdminResourceView resource={record} emptyTitle="" errorTitle="Không tải được bệnh án">
          {(data) => (
            <View style={styles.card}>
              <DetailField label="Bệnh nhân" value={text(data.full_name)} />
              <DetailField label="Loại bệnh án" value={recordTypeLabel(data.record_type)} />
              <DetailField label="Trạng thái" value={text(data.status)} />
              <DetailField label="Chẩn đoán tuyến trước" value={text(data.referral_diagnosis)} />
              <DetailField label="Chẩn đoán ban đầu" value={text(data.initial_clinic_diagnosis)} />
              <DetailField label="Khởi phát (tuần)" value={text(data.onset_duration_weeks)} />
              <DetailField label="Khám lần đầu" value={text(data.first_examination_at)} />
            </View>
          )}
        </AdminResourceView>

        <ThemedText themeColor="inkTertiary" style={styles.section}>
          Các lần khám
        </ThemedText>
        <AdminResourceView
          resource={exams}
          isEmpty={(list) => list.length === 0}
          emptyTitle="Chưa có lần khám nào"
          errorTitle="Không tải được các lần khám">
          {(list) =>
            list.map((exam) => (
              <UserRow
                key={exam.exam_id}
                avatarInitials={String(exam.visit_number ?? '#')}
                avatarTone="cyan"
                title={`Lần khám ${text(exam.visit_number)}`}
                subtitle={`${text(exam.exam_date)} · ${text(exam.doctor?.doctor_name)}`}
                minHeight={68}
                onPress={() => router.push(Routes.nurse.exam(String(exam.exam_id)))}
              />
            ))
          }
        </AdminResourceView>
      </ScrollView>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  content: { gap: 12, paddingTop: 6, paddingHorizontal: 24, paddingBottom: 16 },
  card: { paddingVertical: 4, paddingHorizontal: 14, borderRadius: 14, backgroundColor: Colors.placeholderFill },
  section: { marginTop: 8, fontSize: 13, lineHeight: 20, fontWeight: 600 },
});
