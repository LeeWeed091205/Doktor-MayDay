// DISABLED 2026-12-14: the template-based record flow is replaced by src/doctor/pages/medical-record/* (record types CAP/MAN, sections of the backend).
// The original source is kept below, commented out, for reference.

export default function DisabledScreen() {
  return null;
}

// import { useLocalSearchParams, useRouter } from 'expo-router';
// import { useCallback, useEffect, useState } from 'react';
// import { ActivityIndicator, StyleSheet, View } from 'react-native';
// import { useSafeAreaInsets } from 'react-native-safe-area-context';
//
// import { searchPatients } from '@/doctor/api/patients';
// import { getRecord, type MedicalRecord } from '@/doctor/api/records';
// import { resetNotice } from '@/shared/auth/reset-error';
// import { AuthBackground } from '@/shared/components/auth/auth-background';
// import { AuthNoticeCard } from '@/shared/components/auth/auth-notice-card';
// import { AntIcon } from '@/shared/components/icons/ant-icon';
// import { MedicalCrossIllustration } from '@/doctor/components/patients/illustrations/medical-cross';
// import { RecordHeader } from '@/doctor/components/records/record-header';
// import { RecordPatientBar } from '@/doctor/components/records/record-patient-bar';
// import { RecordScreen } from '@/doctor/components/records/record-screen';
// import { ReadOnlyChip } from '@/doctor/components/records/save-chip';
// import { ThemedText } from '@/shared/components/themed-text';
// import { Button } from '@/shared/components/ui/button';
// import { formatDate, formatDateTime } from '@/doctor/components/worklist/format';
// import { Colors } from '@/shared/constants/theme';
//
// type LoadState =
//   | { kind: 'loading' }
//   | { kind: 'ready'; record: MedicalRecord; now: Date }
//   | { kind: 'error'; error: unknown };
//
// /** BS-43: a finished record, read only: when it was finished, what to do at the next visit, and who edited what. */
// export default function CompletedRecordScreen() {
//   const router = useRouter();
//   const insets = useSafeAreaInsets();
//   const { id } = useLocalSearchParams<{ id: string }>();
//   const [state, setState] = useState<LoadState>({ kind: 'loading' });
//   const [leaving, setLeaving] = useState(false);
//
//   const load = useCallback(() => {
//     let active = true;
//     getRecord(id)
//       .then((record) => active && setState({ kind: 'ready', record, now: new Date() }))
//       .catch((error: unknown) => active && setState({ kind: 'error', error }));
//     return () => {
//       active = false;
//     };
//   }, [id]);
//
//   useEffect(() => load(), [load]);
//
//   // A record that is not finished has no read-only view: it goes back to the overview.
//   const unfinished = state.kind === 'ready' && state.record.status !== 'completed';
//   useEffect(() => {
//     if (unfinished) {
//       router.replace({ pathname: '/record/[id]', params: { id } });
//     }
//   }, [unfinished, id, router]);
//
//   function handleRetry() {
//     setState({ kind: 'loading' });
//     load();
//   }
//
//   async function handleBackToPatient(record: MedicalRecord) {
//     setLeaving(true);
//     let patientId = record.patient.patientId;
//     if (!patientId) {
//       // A record from the worklist knows the patient code, not the id used by the patient screens: look the patient up.
//       try {
//         const { items } = await searchPatients(record.patient.name, 'name');
//         patientId = items.find((item) => item.code === record.patient.code)?.id;
//       } catch (error) {
//         console.warn('Cannot look up the patient of the record', error);
//       }
//     }
//     setLeaving(false);
//     if (patientId) {
//       router.dismissTo({ pathname: '/patient/[id]', params: { id: patientId } });
//     } else {
//       router.back();
//     }
//   }
//
//   if (state.kind !== 'ready') {
//     return (
//       <AuthBackground>
//         <RecordHeader title="Bệnh án mày đay mạn" />
//         {state.kind === 'loading' ? (
//           <View style={styles.centered}>
//             <ActivityIndicator color={Colors.primary} size="large" accessibilityLabel="Đang tải bệnh án" />
//           </View>
//         ) : (
//           <View style={styles.errorBox}>
//             {/* Copy drafted by the agent: the design has no load-error state for BS-43. Needs designer sign-off. */}
//             <AuthNoticeCard tone="error" icon="CloseCircleFilled" {...resetNotice(state.error, 'Không tải được bệnh án')} />
//             <Button label="Thử lại" shape="pill" onPress={handleRetry} />
//           </View>
//         )}
//       </AuthBackground>
//     );
//   }
//
//   const { record, now } = state;
//   const followUpDate = formatDate(record.followUp?.date);
//
//   return (
//     <RecordScreen
//       gap={18}
//       header={
//         <RecordHeader
//           title="Bệnh án mày đay mạn"
//           subtitle={`${record.recordId} · ${record.templateName}`}
//           right={<ReadOnlyChip />}
//         />
//       }
//       patientBar={<RecordPatientBar patient={record.patient} now={now} badge="completed" />}
//       footer={
//         <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 16) }]}>
//           <Button
//             label="Về hồ sơ bệnh nhân"
//             variant="secondary"
//             shape="pill"
//             loading={leaving}
//             onPress={() => void handleBackToPatient(record)}
//           />
//         </View>
//       }>
//       <View style={styles.success}>
//         <View style={styles.check}>
//           <AntIcon name="CheckOutlined" size={22} color={Colors.onPrimary} />
//         </View>
//         <View style={styles.successText}>
//           <ThemedText style={styles.successTitle}>Đã hoàn tất {formatDateTime(record.completedAt)}</ThemedText>
//           <ThemedText themeColor="inkSecondary" style={styles.successMeta}>
//             {[record.completedBy, followUpDate ? `Tái khám ${followUpDate}` : undefined].filter(Boolean).join(' · ')}
//           </ThemedText>
//         </View>
//         <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.cross}>
//           <MedicalCrossIllustration size={56} />
//         </View>
//       </View>
//
//       {record.nextStep ? (
//         <View style={styles.block}>
//           <ThemedText accessibilityRole="header" style={styles.blockTitle}>
//             Hướng xử trí lần sau
//           </ThemedText>
//           <ThemedText themeColor="inkSecondary" style={styles.blockText}>
//             {record.nextStep}
//           </ThemedText>
//         </View>
//       ) : null}
//
//       <View>
//         <ThemedText accessibilityRole="header" style={[styles.blockTitle, styles.auditTitle]}>
//           Lịch sử chỉnh sửa
//         </ThemedText>
//         {record.audit.map((entry, index) => (
//           <View key={`${entry.at}-${index}`} style={styles.audit}>
//             <View style={styles.rail}>
//               <View style={styles.dot} />
//               <View style={styles.line} />
//             </View>
//             <View style={styles.auditText}>
//               <ThemedText style={styles.auditName}>{entry.title}</ThemedText>
//               <ThemedText themeColor="inkTertiary" style={styles.auditMeta}>
//                 {entry.by} · {formatDateTime(entry.at).replace(/\/\d{4}/, '')}
//               </ThemedText>
//             </View>
//           </View>
//         ))}
//       </View>
//     </RecordScreen>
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
//     paddingTop: 16,
//     paddingHorizontal: 24,
//   },
//   bar: {
//     paddingTop: 12,
//     paddingHorizontal: 24,
//   },
//   success: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 12,
//     paddingVertical: 14,
//     paddingHorizontal: 16,
//     borderRadius: 16,
//     borderWidth: 1,
//     borderColor: Colors.tagSuccessBorder,
//     backgroundColor: Colors.successSoft,
//   },
//   check: {
//     width: 44,
//     height: 44,
//     alignItems: 'center',
//     justifyContent: 'center',
//     borderRadius: 22,
//     backgroundColor: Colors.chartGreen,
//   },
//   successText: {
//     flex: 1,
//     minWidth: 0,
//   },
//   successTitle: {
//     fontSize: 16,
//     lineHeight: 24,
//     fontWeight: 600,
//   },
//   successMeta: {
//     fontSize: 13,
//     lineHeight: 20,
//   },
//   cross: {
//     marginVertical: -6,
//     marginHorizontal: -4,
//   },
//   block: {
//     gap: 6,
//   },
//   blockTitle: {
//     fontSize: 16,
//     lineHeight: 24,
//     fontWeight: 600,
//   },
//   blockText: {
//     fontSize: 14,
//     lineHeight: 22,
//   },
//   auditTitle: {
//     paddingBottom: 8,
//   },
//   audit: {
//     flexDirection: 'row',
//     gap: 12,
//   },
//   rail: {
//     width: 10,
//     alignItems: 'center',
//   },
//   dot: {
//     width: 10,
//     height: 10,
//     marginTop: 6,
//     borderRadius: 5,
//     backgroundColor: Colors.primary,
//   },
//   line: {
//     flex: 1,
//     width: 2,
//     backgroundColor: Colors.borderSecondary,
//   },
//   auditText: {
//     flex: 1,
//     paddingBottom: 12,
//   },
//   auditName: {
//     fontSize: 14,
//     lineHeight: 22,
//     fontWeight: 500,
//   },
//   auditMeta: {
//     fontSize: 12,
//     lineHeight: 18,
//   },
// });
//
