import { Redirect, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getAppointment, type Appointment } from '@/patient/api/home';
import { AuthBackground } from '@/shared/components/auth/auth-background';
import { AntIcon } from '@/shared/components/icons/ant-icon';
import { AppointmentCard } from '@/patient/components/appointment-card';
import { ThemedText } from '@/shared/components/themed-text';
import { Button } from '@/shared/components/ui/button';
import { Colors } from '@/shared/constants/theme';
import { usePatientGate } from '@/patient/logic/session-gate';
import { mockOnlyScreen } from '@/patient/logic/mock-only';

/**
 * BN-68: the follow-up appointment, what to do before the visit and the earlier visits. The design calls it a proposed
 * screen ("chờ chốt": the documents have no appointment entity), so the data is a sample and "Thêm vào lịch điện thoại"
 * only marks itself as done; no event is written to the phone's calendar (ASSUMPTION).
 */
function AppointmentScreen() {
  const gate = usePatientGate();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [appointment, setAppointment] = useState<Appointment | null>(null);
  const [failed, setFailed] = useState(false);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    let active = true;
    getAppointment()
      .then((loaded) => active && setAppointment(loaded))
      .catch(() => active && setFailed(true));
    return () => {
      active = false;
    };
  }, []);

  if (gate === 'checking') {
    return null;
  }
  if (gate === 'denied') {
    return <Redirect href="/welcome" />;
  }

  return (
    <AuthBackground>
      <View style={[styles.header, { marginTop: insets.top }]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Quay lại" onPress={() => router.back()} style={styles.back}>
          <AntIcon name="ArrowLeftOutlined" size={22} color={Colors.text} />
        </Pressable>
        <ThemedText accessibilityRole="header" style={styles.headerTitle}>
          Lịch hẹn tái khám
        </ThemedText>
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        {failed ? (
          <ThemedText themeColor="error" style={styles.failed}>
            Không tải được lịch hẹn. Kiểm tra kết nối mạng rồi thử lại.
          </ThemedText>
        ) : null}
        {appointment ? (
          <>
            <AppointmentCard
              monthLabel={appointment.monthLabel}
              day={appointment.day}
              whenLine={appointment.whenLine}
              doctor={appointment.doctor}
              place={appointment.place}
            />
            <View style={styles.block}>
              <ThemedText accessibilityRole="header" style={styles.sectionTitle}>
                Trước buổi khám
              </ThemedText>
              {appointment.prep.map((item) => (
                <View key={item.id} style={styles.prep}>
                  <View style={[styles.box, item.done && styles.boxDone]}>
                    {item.done ? <AntIcon name="CheckOutlined" size={14} color={Colors.onPrimary} /> : null}
                  </View>
                  <ThemedText style={styles.prepLabel}>{item.label}</ThemedText>
                  <ThemedText style={[styles.prepDetail, item.done || item.id === 'uas7' ? styles.detailPrimary : styles.detailTodo]}>
                    {item.detail}
                  </ThemedText>
                </View>
              ))}
            </View>
            <View>
              <ThemedText accessibilityRole="header" style={[styles.sectionTitle, styles.previousTitle]}>
                Lần khám trước
              </ThemedText>
              {appointment.previous.map((visit) => (
                <View key={visit.label} style={styles.previousRow}>
                  <AntIcon name="CheckCircleFilled" size={18} color={Colors.chartGreen} />
                  <ThemedText style={styles.previousLabel}>{visit.label}</ThemedText>
                  <ThemedText themeColor="inkTertiary" style={styles.previousDate}>
                    {visit.date}
                  </ThemedText>
                </View>
              ))}
            </View>
          </>
        ) : null}
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: 8 + Math.max(insets.bottom, 16) }]}>
        <Button
          shape="pill"
          elevated
          label={added ? 'Đã thêm vào lịch' : 'Thêm vào lịch điện thoại'}
          disabled={!appointment || added}
          onPress={() => setAdded(true)}
        />
      </View>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  header: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingLeft: 8,
    paddingRight: 16,
  },
  back: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    fontSize: 20,
    lineHeight: 28,
    fontWeight: 600,
  },
  content: {
    gap: 18,
    paddingTop: 6,
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  failed: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: 400,
  },
  block: {
    gap: 10,
  },
  sectionTitle: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: 600,
  },
  prep: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.borderSecondary,
    backgroundColor: Colors.background,
  },
  box: {
    width: 22,
    height: 22,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: Colors.tagDefaultBorder,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxDone: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primary,
  },
  prepLabel: {
    flex: 1,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 400,
  },
  prepDetail: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: 600,
  },
  detailTodo: {
    color: Colors.warning,
  },
  detailPrimary: {
    color: Colors.primary,
  },
  previousTitle: {
    marginBottom: 4,
  },
  previousRow: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSecondary,
  },
  previousLabel: {
    flex: 1,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: 400,
  },
  previousDate: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: 400,
  },
  footer: {
    paddingTop: 12,
    paddingHorizontal: 24,
  },
});

export default mockOnlyScreen(AppointmentScreen, 'Lịch hẹn tái khám');
