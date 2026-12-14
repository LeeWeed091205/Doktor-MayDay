import { useLocalSearchParams, useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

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
                <DetailField label="Lần khám" value={text(data.visit_number)} />
                <DetailField label="Ngày khám" value={text(data.exam_date)} />
                <DetailField label="Bác sĩ" value={text(data.doctor?.doctor_name)} />
                <DetailField label="Phòng khám" value={text(data.clinic?.clinic_name)} />
                <DetailField label="Có sốt" value={yesNo(data.has_fever)} />
                <DetailField label="Nhiệt độ sốt (°C)" value={text(data.fever_temperature_c)} />
                <DetailField label="Đã lấy huyết thanh" value={yesNo(data.serum_sample_collected)} />
                <DetailField label="Tóm tắt" value={text(data.visit_summary)} />
                <DetailField label="Kế hoạch lần sau" value={text(data.next_visit_plan)} />
                <DetailField label="Dặn dò" value={text(data.instructions)} />
                <DetailField label="Hẹn tái khám" value={text(data.follow_up_date)} />
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Test kích thích"
                onPress={() => router.push(Routes.nurse.stimulation(String(data.record_id), id))}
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
              <View key={vital.vital_sign_id} style={styles.card}>
                <DetailField label="Thời điểm đo" value={text(vital.measured_at)} />
                <DetailField label="Ý thức" value={text(vital.consciousness_level)} />
                <DetailField label="Nhiệt độ (°C)" value={text(vital.temperature)} />
                <DetailField label="Mạch (lần/phút)" value={text(vital.heart_rate)} />
                <DetailField
                  label="Huyết áp (mmHg)"
                  value={vital.systolic_blood_pressure === null ? '—' : `${vital.systolic_blood_pressure}/${text(vital.diastolic_blood_pressure)}`}
                />
                <DetailField label="Nhịp thở (lần/phút)" value={text(vital.respiratory_rate)} />
                <DetailField label="SpO2 (%)" value={text(vital.oxygen_saturation)} />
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
