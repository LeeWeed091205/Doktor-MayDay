import { useLocalSearchParams, useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import { EXAM_STATUS_LABEL } from '@/doctor/api/exams';
import { RECORD_STATUS_LABEL, RECORD_TYPE_LABEL, recordCode } from '@/doctor/api/medical-records';
import { formatDay, formatMoment } from '@/doctor/components/medical-record/dates';
import { getRecord, listExams } from '@/nurse/api/records';
import { text } from '@/nurse/logic/labels';
import { DetailField } from '@/admin/components/detail-field';
import { AdminScreenHeader } from '@/admin/components/screen-header';
import { AdminResourceView } from '@/admin/components/states';
import { StatusTag, UserRow } from '@/admin/components/user-row';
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
      <AdminScreenHeader title="Chi tiết bệnh án" subtitle={recordCode(id)} onBack={() => router.back()} />
      <ScrollView contentContainerStyle={styles.content}>
        <AdminResourceView resource={record} emptyTitle="" errorTitle="Không tải được bệnh án">
          {(data) => (
            <View style={styles.card}>
              <DetailField label="Bệnh nhân" value={text(data.patientName)} />
              <DetailField label="Loại bệnh án" value={data.type ? RECORD_TYPE_LABEL[data.type] : '—'} />
              <DetailField label="Trạng thái" value={data.status ? RECORD_STATUS_LABEL[data.status] : '—'} />
              <DetailField label="Chẩn đoán tuyến trước" value={text(data.referralDiagnosis)} />
              <DetailField label="Chẩn đoán ban đầu" value={text(data.initialClinicDiagnosis)} />
              <DetailField label="Khởi phát (tuần)" value={text(data.onsetWeeks)} />
              <DetailField label="Khám lần đầu" value={text(formatMoment(data.firstExaminationAt))} />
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
                key={exam.id}
                avatarInitials={String(exam.visitNumber ?? '#')}
                avatarTone="cyan"
                title={`Lần khám ${text(exam.visitNumber)}`}
                subtitle={`${text(formatDay(exam.date))} · ${text(exam.doctorName)}`}
                minHeight={68}
                trailing={
                  exam.status ? (
                    <StatusTag label={EXAM_STATUS_LABEL[exam.status]} tone={exam.status === 'completed' ? 'success' : 'gold'} />
                  ) : undefined
                }
                onPress={() => router.push(Routes.nurse.exam(exam.id))}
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
