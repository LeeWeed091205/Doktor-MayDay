import { useLocalSearchParams, useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { EXAM_STATUS_LABEL } from '@/doctor/api/exams';
import { formatDay, formatMoment } from '@/doctor/components/medical-record/dates';
import { getExam, listVitalSigns } from '@/nurse/api/records';
import { text, yesNo } from '@/nurse/logic/labels';
import { DetailField } from '@/admin/components/detail-field';
import { AdminScreenHeader } from '@/admin/components/screen-header';
import { AdminResourceView } from '@/admin/components/states';
import { useAdminResource } from '@/admin/logic/use-admin-resource';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';
import { Routes } from '@/routes';

/** One visit (`GET /exams/{id}`) with its vital signs (`GET /vital-signs?exam_id=`) and the way into the stimulation test. */
export default function NurseExamScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const exam = useAdminResource(() => getExam(id));
  const vitals = useAdminResource(() => listVitalSigns(id));

  return (
    <AuthBackground>
      <AdminScreenHeader title="Lần khám" subtitle={`Mã ${id}`} onBack={() => router.back()} />
      <ScrollView contentContainerStyle={styles.content}>
        <AdminResourceView resource={exam} emptyTitle="" errorTitle="Không tải được lần khám">
          {(data) => (
            <>
              <View style={styles.card}>
                <DetailField label="Lần khám" value={text(data.visitNumber)} />
                {data.status ? <DetailField label="Trạng thái" value={EXAM_STATUS_LABEL[data.status]} /> : null}
                <DetailField label="Ngày khám" value={text(formatDay(data.date))} />
                <DetailField label="Bác sĩ" value={text(data.doctorName)} />
                <DetailField label="Phòng khám" value={text(data.clinicName)} />
                <DetailField label="Có sốt" value={yesNo(data.hasFever)} />
                <DetailField label="Nhiệt độ sốt (°C)" value={text(data.temperature)} />
                <DetailField label="Đã lấy huyết thanh" value={yesNo(data.serumCollected)} />
                <DetailField label="Tóm tắt" value={text(data.summary)} />
                <DetailField label="Kế hoạch lần sau" value={text(data.nextPlan)} />
                <DetailField label="Dặn dò" value={text(data.instructions)} />
                <DetailField label="Hẹn tái khám" value={text(formatDay(data.followUpDate))} />
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Test kích thích"
                onPress={() => router.push(Routes.nurse.stimulation(data.recordId, id))}
                style={styles.link}>
                <AntIcon name="ExperimentOutlined" size={18} color={Colors.primary} />
                <ThemedText style={styles.linkLabel}>Test kích thích</ThemedText>
                <ThemedText themeColor="inkTertiary">›</ThemedText>
              </Pressable>
            </>
          )}
        </AdminResourceView>

        <ThemedText themeColor="inkTertiary" style={styles.section}>
          Sinh hiệu
        </ThemedText>
        <AdminResourceView
          resource={vitals}
          isEmpty={(list) => list.length === 0}
          emptyTitle="Chưa đo sinh hiệu"
          errorTitle="Không tải được sinh hiệu">
          {(list) =>
            list.map((vital) => (
              <View key={vital.id} style={styles.card}>
                <DetailField label="Thời điểm đo" value={text(formatMoment(vital.measuredAt))} />
                <DetailField label="Ý thức" value={text(vital.consciousness)} />
                <DetailField label="Nhiệt độ (°C)" value={text(vital.temperature)} />
                <DetailField label="Mạch (lần/phút)" value={text(vital.heartRate)} />
                <DetailField
                  label="Huyết áp (mmHg)"
                  value={vital.systolic === null ? '—' : `${vital.systolic}/${text(vital.diastolic)}`}
                />
                <DetailField label="Nhịp thở (lần/phút)" value={text(vital.respiratoryRate)} />
                <DetailField label="SpO2 (%)" value={text(vital.spo2)} />
              </View>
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
  link: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52, paddingHorizontal: 14, borderRadius: 14, backgroundColor: Colors.primarySoft },
  linkLabel: { flex: 1, fontSize: 15, lineHeight: 22, fontWeight: 500 },
  section: { marginTop: 8, fontSize: 13, lineHeight: 20, fontWeight: 600 },
});
