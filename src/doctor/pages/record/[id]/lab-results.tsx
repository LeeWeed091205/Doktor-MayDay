// DISABLED 2026-12-14: the template-based record flow is replaced by src/doctor/pages/medical-record/* (record types CAP/MAN, sections of the backend).
// The original source is kept below, commented out, for reference.

export default function DisabledScreen() {
  return null;
}

// import { useLocalSearchParams } from 'expo-router';
// import { useCallback, useEffect, useState } from 'react';
// import { StyleSheet, View } from 'react-native';
//
// import { getLabOrders, type LabOrdersResult } from '@/doctor/api/attachments';
// import { ApiError } from '@/shared/api/client';
// import { getRecord, type MedicalRecord } from '@/doctor/api/records';
// import { AttachmentEmpty, AttachmentError, AttachmentLoading } from '@/doctor/components/attachments/attachment-states';
// import { HisValues, LabResultCard } from '@/doctor/components/attachments/lab-result-card';
// import { LabStatusTag } from '@/doctor/components/attachments/lab-status-tag';
// import { RecordHeader } from '@/doctor/components/records/record-header';
// import { RecordPatientBar } from '@/doctor/components/records/record-patient-bar';
// import { RecordScreen } from '@/doctor/components/records/record-screen';
// import { ThemedText } from '@/shared/components/themed-text';
//
// type LoadState =
//   | { kind: 'loading' }
//   | { kind: 'ready'; record: MedicalRecord; result: LabOrdersResult; now: Date }
//   | { kind: 'error'; error: unknown };
//
// function pad(value: number): string {
//   return String(value).padStart(2, '0');
// }
//
// /** "09/10 08:50": the design writes the day and month without the year. */
// function shortDateTime(iso: string | undefined): string {
//   const date = iso ? new Date(iso) : undefined;
//   if (!date || Number.isNaN(date.getTime())) {
//     return '';
//   }
//   return `${pad(date.getDate())}/${pad(date.getMonth() + 1)} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
// }
//
// /** BS-38 "Kết quả xét nghiệm": the orders of a record with their results and the values sent by the HIS. Read only. */
// export default function LabResultsScreen() {
//   const { id } = useLocalSearchParams<{ id: string }>();
//   const [state, setState] = useState<LoadState>({ kind: 'loading' });
//
//   const load = useCallback(() => {
//     let active = true;
//     Promise.all([getRecord(id), getLabOrders(id)])
//       .then(([record, result]) => active && setState({ kind: 'ready', record, result, now: new Date() }))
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
//   const header = <RecordHeader title="Kết quả xét nghiệm" subtitle={id} />;
//
//   if (state.kind !== 'ready') {
//     return (
//       <RecordScreen header={header}>
//         {state.kind === 'loading' ? (
//           <AttachmentLoading />
//         ) : (
//           <AttachmentError
//             title="Không tải được kết quả xét nghiệm"
//             status={state.error instanceof ApiError ? state.error.status : undefined}
//             traceId={state.error instanceof Error && 'traceId' in state.error ? String(state.error.traceId) : undefined}
//             onRetry={handleRetry}
//           />
//         )}
//       </RecordScreen>
//     );
//   }
//
//   const { record, result, now } = state;
//   const pending = result.orders.filter((order) => order.status === 'pending').length;
//
//   return (
//     <RecordScreen
//       header={header}
//       patientBar={<RecordPatientBar patient={record.patient} now={now} badge={record.status} />}>
//       {result.orders.length === 0 ? (
//         // Copy drafted by the agent: the design has no empty state for the results.
//         <AttachmentEmpty text="Chưa có chỉ định xét nghiệm." />
//       ) : (
//         <>
//           <View style={styles.summary}>
//             <ThemedText themeColor="inkSecondary" style={styles.summaryText}>
//               Chỉ định {shortDateTime(result.orderedAt)} · {result.orders.length} mục
//             </ThemedText>
//             {pending > 0 ? <LabStatusTag status="pending" label={`${pending} đang chờ`} /> : null}
//           </View>
//           {result.orders.map((order) => (
//             <LabResultCard key={order.id} order={order} />
//           ))}
//         </>
//       )}
//
//       {result.hisValues.length > 0 ? (
//         <>
//           <ThemedText themeColor="inkTertiary" style={styles.section}>
//             CHỈ SỐ TỪ HIS · {result.hisSyncedAt}
//           </ThemedText>
//           <HisValues values={result.hisValues} />
//         </>
//       ) : null}
//     </RecordScreen>
//   );
// }
//
// const styles = StyleSheet.create({
//   summary: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 8,
//   },
//   summaryText: {
//     flex: 1,
//     fontSize: 14,
//     lineHeight: 22,
//   },
//   section: {
//     fontSize: 13,
//     lineHeight: 20,
//     fontWeight: 600,
//   },
// });
//
