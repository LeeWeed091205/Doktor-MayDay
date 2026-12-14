// DISABLED 2026-12-14: BS-24 UAS7 history is now a card on the 'Diễn biến tại nhà' tab of D3
// The original source is kept below, commented out, for reference.

export default function DisabledScreen() {
  return null;
}

// import { useLocalSearchParams } from 'expo-router';
// import { useCallback, useEffect, useState } from 'react';
// import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
//
// import { getPatient, type Patient } from '@/doctor/api/patients';
// import { resetNotice } from '@/shared/auth/reset-error';
// import { AuthBackground } from '@/shared/components/auth/auth-background';
// import { AuthNoticeCard } from '@/shared/components/auth/auth-notice-card';
// import { PatientHeader } from '@/doctor/components/patients/patient-header';
// import { PatientTag } from '@/doctor/components/patients/tags';
// import { UasChart } from '@/doctor/components/patients/uas-chart';
// import { ThemedText } from '@/shared/components/themed-text';
// import { Button } from '@/shared/components/ui/button';
// import { formatDate } from '@/doctor/components/worklist/format';
// import { Colors } from '@/shared/constants/theme';
//
// type LoadState = { kind: 'loading' } | { kind: 'ready'; patient: Patient } | { kind: 'error'; error: unknown };
//
// /** BS-24: UAS7 history of a patient, read only. */
// export default function PatientUas7Screen() {
//   const { id } = useLocalSearchParams<{ id: string }>();
//   const [state, setState] = useState<LoadState>({ kind: 'loading' });
//
//   const load = useCallback(() => {
//     let active = true;
//     getPatient(id)
//       .then((patient) => active && setState({ kind: 'ready', patient }))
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
//   const subtitle = state.kind === 'ready' ? `${state.patient.name} · ${state.patient.code}` : undefined;
//
//   return (
//     <AuthBackground>
//       <PatientHeader title="Lịch sử UAS7" subtitle={subtitle} />
//
//       {state.kind === 'loading' ? (
//         <View style={styles.centered}>
//           <ActivityIndicator color={Colors.primary} size="large" accessibilityLabel="Đang tải lịch sử UAS7" />
//         </View>
//       ) : null}
//
//       {state.kind === 'error' ? (
//         <View style={styles.errorBox}>
//           {/* Copy drafted by the agent: the design has no load-error state for BS-24. Needs designer sign-off. */}
//           <AuthNoticeCard
//             tone="error"
//             icon="CloseCircleFilled"
//             {...resetNotice(state.error, 'Không tải được lịch sử UAS7')}
//           />
//           <Button label="Thử lại" shape="pill" onPress={handleRetry} />
//         </View>
//       ) : null}
//
//       {state.kind === 'ready' ? (
//         <ScrollView contentContainerStyle={styles.content}>
//           <View style={styles.tags}>
//             <PatientTag label="Bệnh nhân tự khai" tone="purple" />
//             <PatientTag label="Điểm do hệ thống tính" tone="default" />
//           </View>
//
//           {state.patient.uasWeeks && state.patient.uasWeeks.length > 0 ? (
//             <>
//               <UasChart weeks={state.patient.uasWeeks} />
//               <View style={styles.rows}>
//                 <ThemedText accessibilityRole="header" style={styles.sectionTitle}>
//                   Chi tiết theo tuần
//                 </ThemedText>
//                 {(state.patient.uasRows ?? []).map((row) => (
//                   <View key={row.weekEnd} style={styles.row}>
//                     <View style={styles.rowHead}>
//                       <ThemedText style={styles.rowTitle}>Tuần đến {formatDate(row.weekEnd)}</ThemedText>
//                       <ThemedText themeColor="primary" style={styles.rowScore}>
//                         UAS7 {row.uas}
//                       </ThemedText>
//                     </View>
//                     <ThemedText themeColor="inkSecondary" style={styles.rowMeta}>
//                       ISS7 (ngứa) {row.iss} · HSS7 (sẩn phù) {row.hss}
//                     </ThemedText>
//                     <ThemedText themeColor="inkTertiary" style={styles.rowMeta}>
//                       Ghi chú: {row.note}
//                     </ThemedText>
//                   </View>
//                 ))}
//               </View>
//             </>
//           ) : (
//             // Copy drafted by the agent: the design always shows data. Needs designer sign-off.
//             <ThemedText themeColor="inkSecondary" style={styles.empty}>
//               Chưa có điểm UAS7 nào.
//             </ThemedText>
//           )}
//         </ScrollView>
//       ) : null}
//     </AuthBackground>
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
//   tags: {
//     flexDirection: 'row',
//     flexWrap: 'wrap',
//     gap: 6,
//   },
//   rows: {
//     gap: 10,
//   },
//   sectionTitle: {
//     fontSize: 16,
//     lineHeight: 24,
//     fontWeight: 600,
//   },
//   row: {
//     gap: 6,
//     paddingVertical: 12,
//     paddingHorizontal: 14,
//     borderRadius: 12,
//     backgroundColor: Colors.fillQuaternary,
//   },
//   rowHead: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'center',
//   },
//   rowTitle: {
//     fontSize: 15,
//     lineHeight: 22,
//     fontWeight: 600,
//   },
//   rowScore: {
//     fontSize: 16,
//     lineHeight: 24,
//     fontWeight: 600,
//   },
//   rowMeta: {
//     fontSize: 13,
//     lineHeight: 20,
//   },
//   empty: {
//     fontSize: 14,
//     lineHeight: 21,
//   },
// });
//
