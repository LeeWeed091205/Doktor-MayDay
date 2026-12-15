// DISABLED 2026-12-14: BS-23 patient profile is replaced by the patient card on D3 (medical-record/[id])
// The original source is kept below, commented out, for reference.

export default function DisabledScreen() {
  return null;
}

// import { useLocalSearchParams, useRouter } from 'expo-router';
// import { useCallback, useEffect, useState } from 'react';
// import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
//
// import { getPatient, type Patient } from '@/doctor/api/patients';
// import { Routes } from '@/routes';
// import { resetNotice } from '@/shared/auth/reset-error';
// import { AuthBackground } from '@/shared/components/auth/auth-background';
// import { AuthNoticeCard } from '@/shared/components/auth/auth-notice-card';
// import { AntIcon } from '@/shared/components/icons/ant-icon';
// import { BottomActionBar } from '@/doctor/components/patients/bottom-action-bar';
// import { HistoryTimeline } from '@/doctor/components/patients/history-timeline';
// import { PatientHeader, patientHeaderStyles } from '@/doctor/components/patients/patient-header';
// import { PatientHero } from '@/doctor/components/patients/patient-hero';
// import { ProfileTabs, type ProfileTab } from '@/doctor/components/patients/profile-tabs';
// import { ThemedText } from '@/shared/components/themed-text';
// import { Button } from '@/shared/components/ui/button';
// import { Colors } from '@/shared/constants/theme';
//
// type LoadState =
//   | { kind: 'loading' }
//   | { kind: 'ready'; patient: Patient; now: Date }
//   | { kind: 'error'; error: unknown };
//
// /** BS-23: patient profile with the three counters, the tabs and the history of records. */
// export default function PatientProfileScreen() {
//   const router = useRouter();
//   const { id } = useLocalSearchParams<{ id: string }>();
//   const [state, setState] = useState<LoadState>({ kind: 'loading' });
//
//   const load = useCallback(() => {
//     let active = true;
//     getPatient(id)
//       .then((patient) => active && setState({ kind: 'ready', patient, now: new Date() }))
//       .catch((error: unknown) => active && setState({ kind: 'error', error }));
//     return () => {
//       active = false;
//     };
//   }, [id]);
//
//   useEffect(() => load(), [load]);
//
//   function handleRetry() {
//     setState({ kind: 'loading' });
//     load();
//   }
//
//   function handleTab(tab: ProfileTab) {
//     if (tab === 'uas7') {
//       router.push({ pathname: '/patient/[id]/uas7', params: { id } });
//     } else if (tab === 'lesions') {
//       router.push({ pathname: '/patient/[id]/lesions', params: { id } });
//     }
//   }
//
//   return (
//     <AuthBackground>
//       <PatientHeader
//         title="Hồ sơ bệnh nhân"
//         serif
//         right={
//           // The phone icon has no behaviour in the design (user choice 2026-12-08: display only).
//           <View
//             accessibilityElementsHidden
//             importantForAccessibility="no-hide-descendants"
//             style={patientHeaderStyles.iconSlot}>
//             <AntIcon name="PhoneOutlined" size={22} color={Colors.text} />
//           </View>
//         }
//       />
//
//       {state.kind === 'loading' ? (
//         <View style={styles.centered}>
//           <ActivityIndicator color={Colors.primary} size="large" accessibilityLabel="Đang tải hồ sơ" />
//         </View>
//       ) : null}
//
//       {state.kind === 'error' ? (
//         <View style={styles.errorBox}>
//           {/* Copy drafted by the agent: the design has no load-error state for BS-23. Needs designer sign-off. */}
//           <AuthNoticeCard
//             tone="error"
//             icon="CloseCircleFilled"
//             {...resetNotice(state.error, 'Không tải được hồ sơ bệnh nhân')}
//           />
//           <Button label="Thử lại" shape="pill" onPress={handleRetry} />
//         </View>
//       ) : null}
//
//       {state.kind === 'ready' ? (
//         <>
//           <ScrollView contentContainerStyle={styles.content}>
//             <PatientHero patient={state.patient} now={state.now} />
//
//             <View style={styles.stats}>
//               <Stat value={state.patient.recordCount} label="Bệnh án" />
//               <Stat value={state.patient.latestUas7} label="UAS7 gần nhất" />
//               <Stat value={state.patient.diseaseWeeks} label="Tuần bệnh" />
//             </View>
//
//             <ProfileTabs value="history" onChange={handleTab} />
//
//             {state.patient.history && state.patient.history.length > 0 ? (
//               <HistoryTimeline
//                 items={state.patient.history}
//                 // D3 shows any record; a completed one is read only there.
//                 onPressItem={(item) => router.push(Routes.doctor.medicalRecord(item.recordId, state.patient.name))}
//               />
//             ) : (
//               // Copy drafted by the agent: the design always shows a history. Needs designer sign-off.
//               <ThemedText themeColor="inkSecondary" style={styles.empty}>
//                 Chưa có bệnh án nào.
//               </ThemedText>
//             )}
//           </ScrollView>
//           <BottomActionBar
//             label="Tạo bệnh án mới"
//             elevated
//             onPress={() =>
//               router.push({ pathname: '/medical-record/new', params: { patientId: state.patient.id, name: state.patient.name } })
//             }
//           />
//         </>
//       ) : null}
//     </AuthBackground>
//   );
// }
//
// function Stat({ value, label }: { value: number | undefined; label: string }) {
//   const text = value === undefined ? '–' : String(value);
//   return (
//     <View accessible accessibilityLabel={`${label}: ${text}`} style={styles.stat}>
//       <ThemedText themeColor="primary" style={styles.statValue}>
//         {text}
//       </ThemedText>
//       <ThemedText themeColor="inkSecondary" style={styles.statLabel}>
//         {label}
//       </ThemedText>
//     </View>
//   );
// }
//
// const styles = StyleSheet.create({
//   centered: {
//     flex: 1,
//     alignItems: 'center',
//     justifyContent: 'center',
//   },
//   errorBox: {
//     gap: 12,
//     paddingTop: 4,
//     paddingHorizontal: 24,
//   },
//   content: {
//     gap: 16,
//     paddingTop: 4,
//     paddingHorizontal: 24,
//     paddingBottom: 24,
//   },
//   stats: {
//     flexDirection: 'row',
//     gap: 8,
//   },
//   stat: {
//     flex: 1,
//     alignItems: 'center',
//     gap: 2,
//     paddingVertical: 12,
//     paddingHorizontal: 4,
//     borderRadius: 12,
//     backgroundColor: Colors.fillQuaternary,
//   },
//   statValue: {
//     fontSize: 18,
//     lineHeight: 26,
//     fontWeight: 600,
//   },
//   statLabel: {
//     fontSize: 12,
//     lineHeight: 18,
//   },
//   empty: {
//     fontSize: 14,
//     lineHeight: 21,
//   },
// });
//
