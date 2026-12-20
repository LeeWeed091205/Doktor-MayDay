import { useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';

import { PRESCRIPTION_STATUSES, STOP_PURPOSES, type StopInstruction } from '@/doctor/api/exam-orders';
import { recordCode } from '@/doctor/api/medical-records';
import { formatDay } from '@/doctor/components/medical-record/dates';
import { LoadError } from '@/doctor/components/medical-record/load-error';
import { PartCard, PartRow } from '@/doctor/components/medical-record/part-card';
import { listMyPrescriptions, type MyPrescription } from '@/patient/api/my-records';
import { ScreenHeader } from '@/patient/components/lesions/screen-header';
import { InfoRows } from '@/patient/components/records/info-rows';
import { useLoad } from '@/patient/logic/use-load';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { ThemedText } from '@/shared/components/themed-text';
import { Colors } from '@/shared/constants/theme';

function statusLabel(status: string): string {
  return PRESCRIPTION_STATUSES.find((option) => option.value === status)?.label ?? status;
}

/** "Ngừng từ 20/12/2026 · 7 ngày · Test kích thích" */
function stopLine(stop: StopInstruction): string {
  const purpose =
    stop.purpose === 'Khac'
      ? stop.otherPurpose || 'Khác'
      : (STOP_PURPOSES.find((option) => option.value === stop.purpose)?.label ?? '');
  return [
    stop.fromDate ? `Ngừng từ ${formatDay(stop.fromDate)}` : '',
    stop.days ? `${stop.days} ngày` : '',
    purpose,
  ]
    .filter(Boolean)
    .join(' · ');
}

function PrescriptionCard({ prescription }: { prescription: MyPrescription }) {
  const day = formatDay(prescription.date);
  // Saving the stop rows makes the backend write their medicine names into the summary: then it only repeats the rows.
  const summary = prescription.stopSummary.trim();
  const showSummary = summary !== '' && summary !== prescription.stops.map((stop) => stop.medication).join(', ');
  return (
    <PartCard
      title={day ? `Đơn ngày ${day}` : 'Đơn thuốc'}
      icon="MedicineBoxOutlined"
      tone={prescription.status === 'DANG_DIEU_TRI' ? 'primary' : 'purple'}
      meta={statusLabel(prescription.status)}>
      {prescription.items.length === 0 ? (
        <ThemedText themeColor="inkTertiary" style={styles.note}>
          Đơn chưa có thuốc.
        </ThemedText>
      ) : (
        <View style={styles.rows}>
          {prescription.items.map((item, index) => (
            <PartRow
              key={`${item.medicineId || item.customName}-${index}`}
              title={item.medicineName || item.customName || 'Thuốc'}
              meta={[item.dosage, item.duration].filter(Boolean).join(' · ')}
            />
          ))}
        </View>
      )}
      <InfoRows rows={[{ label: 'Ghi chú điều trị', value: prescription.notes }]} />
      {prescription.stopNextTime || prescription.stops.length > 0 ? (
        <View style={styles.stop}>
          <ThemedText style={styles.stopTitle}>Ngừng thuốc trước lần khám sau</ThemedText>
          {showSummary ? <ThemedText style={styles.note}>{summary}</ThemedText> : null}
          {prescription.stops.map((stop, index) => (
            <PartRow key={`${stop.medication}-${index}`} title={stop.medication || 'Thuốc'} meta={stopLine(stop)} />
          ))}
        </View>
      ) : null}
    </PartCard>
  );
}

/**
 * P14, the prescriptions of one record (task 6.7), newest first, read only: each medicine with its dose and how long, the
 * doctor's note, and the medicines to stop before the next visit.
 */
export default function MyPrescriptionsScreen() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const load = useCallback(() => listMyPrescriptions(id), [id]);
  const { state, reload } = useLoad(load);

  return (
    <AuthBackground>
      <ScreenHeader title="Đơn thuốc" />
      <ScrollView contentContainerStyle={styles.content}>
        <ThemedText themeColor="inkTertiary" style={styles.subtitle}>
          Hồ sơ {recordCode(id)}
        </ThemedText>
        {state.kind === 'loading' ? <ActivityIndicator color={Colors.primary} size="large" accessibilityLabel="Đang tải đơn thuốc" /> : null}
        {state.kind === 'error' ? <LoadError title="Không tải được đơn thuốc" error={state.error} onRetry={reload} /> : null}
        {state.kind === 'ready' && state.data.length === 0 ? (
          <ThemedText themeColor="inkTertiary" style={styles.note}>
            Bác sĩ chưa kê đơn thuốc nào trong hồ sơ này.
          </ThemedText>
        ) : null}
        {state.kind === 'ready'
          ? state.data.map((prescription) => <PrescriptionCard key={prescription.id} prescription={prescription} />)
          : null}
      </ScrollView>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 16,
    paddingHorizontal: 20,
    paddingTop: 4,
    paddingBottom: 32,
  },
  subtitle: {
    fontSize: 13,
    lineHeight: 18,
  },
  rows: {
    gap: 10,
  },
  note: {
    fontSize: 14,
    lineHeight: 22,
  },
  stop: {
    gap: 8,
    padding: 12,
    borderRadius: 14,
    backgroundColor: Colors.warningSoft,
  },
  stopTitle: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 700,
  },
});
