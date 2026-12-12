import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';

import { getPatient, type Patient } from '@/api/patients';
import { resetNotice } from '@/auth/reset-error';
import { AuthBackground } from '@/components/shared/auth/auth-background';
import { AuthNoticeCard } from '@/components/shared/auth/auth-notice-card';
import { AntIcon } from '@/components/shared/icons/ant-icon';
import { BottomActionBar } from '@/components/doctor/patients/bottom-action-bar';
import { HistoryTimeline } from '@/components/doctor/patients/history-timeline';
import { PatientHeader, patientHeaderStyles } from '@/components/doctor/patients/patient-header';
import { PatientHero } from '@/components/doctor/patients/patient-hero';
import { ProfileTabs, type ProfileTab } from '@/components/doctor/patients/profile-tabs';
import { ThemedText } from '@/components/shared/themed-text';
import { Button } from '@/components/shared/ui/button';
import { Colors } from '@/constants/theme';

type LoadState =
  | { kind: 'loading' }
  | { kind: 'ready'; patient: Patient; now: Date }
  | { kind: 'error'; error: unknown };

/** BS-23: patient profile with the three counters, the tabs and the history of records. */
export default function PatientProfileScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [state, setState] = useState<LoadState>({ kind: 'loading' });

  const load = useCallback(() => {
    let active = true;
    getPatient(id)
      .then((patient) => active && setState({ kind: 'ready', patient, now: new Date() }))
      .catch((error: unknown) => active && setState({ kind: 'error', error }));
    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => load(), [load]);

  function handleRetry() {
    setState({ kind: 'loading' });
    load();
  }

  function handleTab(tab: ProfileTab) {
    if (tab === 'uas7') {
      router.push({ pathname: '/patient/[id]/uas7', params: { id } });
    } else if (tab === 'lesions') {
      router.push({ pathname: '/patient/[id]/lesions', params: { id } });
    }
  }

  return (
    <AuthBackground>
      <PatientHeader
        title="Hồ sơ bệnh nhân"
        serif
        right={
          // The phone icon has no behaviour in the design (user choice 2026-12-08: display only).
          <View
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={patientHeaderStyles.iconSlot}>
            <AntIcon name="PhoneOutlined" size={22} color={Colors.text} />
          </View>
        }
      />

      {state.kind === 'loading' ? (
        <View style={styles.centered}>
          <ActivityIndicator color={Colors.primary} size="large" accessibilityLabel="Đang tải hồ sơ" />
        </View>
      ) : null}

      {state.kind === 'error' ? (
        <View style={styles.errorBox}>
          {/* Copy drafted by the agent: the design has no load-error state for BS-23. Needs designer sign-off. */}
          <AuthNoticeCard
            tone="error"
            icon="CloseCircleFilled"
            {...resetNotice(state.error, 'Không tải được hồ sơ bệnh nhân')}
          />
          <Button label="Thử lại" shape="pill" onPress={handleRetry} />
        </View>
      ) : null}

      {state.kind === 'ready' ? (
        <>
          <ScrollView contentContainerStyle={styles.content}>
            <PatientHero patient={state.patient} now={state.now} />

            <View style={styles.stats}>
              <Stat value={state.patient.recordCount} label="Bệnh án" />
              <Stat value={state.patient.latestUas7} label="UAS7 gần nhất" />
              <Stat value={state.patient.diseaseWeeks} label="Tuần bệnh" />
            </View>

            <ProfileTabs value="history" onChange={handleTab} />

            {state.patient.history && state.patient.history.length > 0 ? (
              <HistoryTimeline
                items={state.patient.history}
                // A record in progress opens its overview, a completed one opens its read-only view.
                onPressItem={(item) =>
                  item.status === 'completed'
                    ? router.push({ pathname: '/record/[id]/completed', params: { id: item.recordId } })
                    : router.push({ pathname: '/record/[id]', params: { id: item.recordId } })
                }
              />
            ) : (
              // Copy drafted by the agent: the design always shows a history. Needs designer sign-off.
              <ThemedText themeColor="inkSecondary" style={styles.empty}>
                Chưa có bệnh án nào.
              </ThemedText>
            )}
          </ScrollView>
          <BottomActionBar
            label="Tạo bệnh án mới"
            elevated
            onPress={() => router.push({ pathname: '/record/new', params: { patientId: state.patient.id } })}
          />
        </>
      ) : null}
    </AuthBackground>
  );
}

function Stat({ value, label }: { value: number | undefined; label: string }) {
  const text = value === undefined ? '–' : String(value);
  return (
    <View accessible accessibilityLabel={`${label}: ${text}`} style={styles.stat}>
      <ThemedText themeColor="primary" style={styles.statValue}>
        {text}
      </ThemedText>
      <ThemedText themeColor="inkSecondary" style={styles.statLabel}>
        {label}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorBox: {
    gap: 12,
    paddingTop: 4,
    paddingHorizontal: 24,
  },
  content: {
    gap: 16,
    paddingTop: 4,
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  stats: {
    flexDirection: 'row',
    gap: 8,
  },
  stat: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    paddingVertical: 12,
    paddingHorizontal: 4,
    borderRadius: 12,
    backgroundColor: Colors.fillQuaternary,
  },
  statValue: {
    fontSize: 18,
    lineHeight: 26,
    fontWeight: 600,
  },
  statLabel: {
    fontSize: 12,
    lineHeight: 18,
  },
  empty: {
    fontSize: 14,
    lineHeight: 21,
  },
});
