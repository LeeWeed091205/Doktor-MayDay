import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { getRedAlertScreenings, type RedAlertScreening } from '@/doctor/api/home-progress';
import type { MedicalRecordDetail } from '@/doctor/api/medical-records';
import { LoadError } from '@/doctor/components/medical-record/load-error';
import { MenuRow } from '@/doctor/components/profile/menu-row';
import { formatDateTime } from '@/doctor/components/worklist/format';
import { Routes } from '@/routes';
import { ThemedText } from '@/shared/components/themed-text';
import { StatusBadge } from '@/shared/components/ui/status-badge';
import { Colors } from '@/shared/constants/theme';

type HomeTabProps = {
  record: MedicalRecordDetail;
};

type ScreeningState =
  | { kind: 'loading' }
  | { kind: 'ready'; screenings: RedAlertScreening[] }
  | { kind: 'error'; error: unknown };

/** The anaphylaxis screenings the patient answered on the app (red alert), newest first. */
function RedAlertSection({ patientId }: { patientId: string }) {
  const [state, setState] = useState<ScreeningState>({ kind: 'loading' });

  const load = useCallback(() => {
    let active = true;
    getRedAlertScreenings(patientId)
      .then((screenings) => active && setState({ kind: 'ready', screenings }))
      .catch((error: unknown) => active && setState({ kind: 'error', error }));
    return () => {
      active = false;
    };
  }, [patientId]);

  useEffect(() => load(), [load]);

  return (
    <View style={styles.section}>
      <ThemedText accessibilityRole="header" style={styles.sectionTitle}>
        Sàng lọc phản vệ
      </ThemedText>
      {state.kind === 'loading' ? (
        <ActivityIndicator color={Colors.primary} accessibilityLabel="Đang tải sàng lọc phản vệ" />
      ) : null}
      {state.kind === 'error' ? (
        <LoadError
          title="Không tải được sàng lọc phản vệ"
          error={state.error}
          onRetry={() => {
            setState({ kind: 'loading' });
            load();
          }}
        />
      ) : null}
      {state.kind === 'ready' && state.screenings.length === 0 ? (
        <ThemedText themeColor="inkSecondary" style={styles.note}>
          Bệnh nhân chưa làm sàng lọc phản vệ trên app.
        </ThemedText>
      ) : null}
      {state.kind === 'ready'
        ? state.screenings.map((screening) => (
            <View key={screening.id} style={styles.screening}>
              <View style={styles.screeningHead}>
                <ThemedText style={styles.screeningTime}>{formatDateTime(screening.at) || 'Không rõ thời điểm'}</ThemedText>
                <StatusBadge
                  label={screening.anaphylaxisRisk ? 'Nguy cơ phản vệ' : 'Không có dấu hiệu'}
                  tone={screening.anaphylaxisRisk ? 'error' : 'success'}
                />
              </View>
              {screening.signs.length > 0 ? (
                <ThemedText themeColor="inkSecondary" style={styles.screeningMeta}>
                  Dấu hiệu: {screening.signs.join(', ')}
                </ThemedText>
              ) : null}
              {screening.calledEmergency ? (
                <ThemedText themeColor="error" style={styles.screeningMeta}>
                  Bệnh nhân đã bấm gọi cấp cứu.
                </ThemedText>
              ) : null}
            </View>
          ))
        : null}
    </View>
  );
}

/**
 * D3 "Diễn biến tại nhà" (D7, task 3.8): what the patient records at home. UAS7 and lesions open the screens of the patient
 * profile, which read the backend; the anaphylaxis screenings are listed here. AAS7 waits for BE-5.
 */
export function HomeTab({ record }: HomeTabProps) {
  const router = useRouter();
  const name = record.patientName || undefined;

  return (
    <View style={styles.tab}>
      <ThemedText themeColor="inkSecondary" style={styles.note}>
        Bệnh nhân tự ghi ở nhà: điểm UAS7 hằng ngày và các đợt tổn thương da.
      </ThemedText>
      <View>
        <MenuRow
          icon="LineChartOutlined"
          label="Nhật ký UAS7"
          onPress={() => router.push(Routes.doctor.patientUas7(record.patientId, { name }))}
        />
        <MenuRow
          icon="PictureOutlined"
          label="Tổn thương da"
          onPress={() =>
            router.push(
              Routes.doctor.patientLesions(record.patientId, {
                name,
                // Lesion episodes hang off a chronic record; for a CAP record every episode of the patient is shown.
                record: record.type === 'MAN' ? record.id : undefined,
              }),
            )
          }
        />
      </View>
      <RedAlertSection patientId={record.patientId} />
    </View>
  );
}

const styles = StyleSheet.create({
  tab: {
    gap: 8,
  },
  note: {
    fontSize: 14,
    lineHeight: 22,
  },
  section: {
    gap: 8,
    paddingTop: 8,
  },
  sectionTitle: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: 600,
  },
  screening: {
    gap: 4,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: Colors.fillQuaternary,
  },
  screeningHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  screeningTime: {
    flexShrink: 1,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 600,
  },
  screeningMeta: {
    fontSize: 13,
    lineHeight: 20,
  },
});
