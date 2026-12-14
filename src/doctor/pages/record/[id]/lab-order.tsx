// DISABLED 2026-12-14: the template-based record flow is replaced by src/doctor/pages/medical-record/* (record types CAP/MAN, sections of the backend).
// The original source is kept below, commented out, for reference.

export default function DisabledScreen() {
  return null;
}

// import { useLocalSearchParams, useRouter } from 'expo-router';
// import { useCallback, useEffect, useState } from 'react';
// import { StyleSheet, View } from 'react-native';
// import { useSafeAreaInsets } from 'react-native-safe-area-context';
//
// import { getLabOrders, listLabCatalog, submitLabOrders, type LabCatalogItem } from '@/doctor/api/attachments';
// import { ApiError } from '@/shared/api/client';
// import { getRecord, type MedicalRecord } from '@/doctor/api/records';
// import { resetNotice, type ResetNotice } from '@/shared/auth/reset-error';
// import { AttachmentError, AttachmentLoading } from '@/doctor/components/attachments/attachment-states';
// import { LabOrderRow } from '@/doctor/components/attachments/lab-order-row';
// import { AuthNoticeCard } from '@/shared/components/auth/auth-notice-card';
// import { PatientInput } from '@/doctor/components/patients/patient-input';
// import { RecordHeader } from '@/doctor/components/records/record-header';
// import { RecordPatientBar } from '@/doctor/components/records/record-patient-bar';
// import { RecordScreen } from '@/doctor/components/records/record-screen';
// import { ThemedText } from '@/shared/components/themed-text';
// import { Button } from '@/shared/components/ui/button';
//
// type LoadState =
//   | { kind: 'loading' }
//   | { kind: 'ready'; record: MedicalRecord; catalog: LabCatalogItem[]; ordered: string[]; now: Date }
//   | { kind: 'error'; error: unknown };
//
// /** Lower case without accents, so "mau" finds "máu" and "dinh" finds "định". */
// function fold(text: string): string {
//   return text
//     .normalize('NFD')
//     .replace(/[̀-ͯ]/g, '')
//     .replace(/đ/g, 'd')
//     .toLowerCase();
// }
//
// function submitNotice(error: unknown): ResetNotice {
//   const title = 'Không gửi được chỉ định';
//   // 409 and 422 carry a sentence written for the doctor; anything else gets the generic copy.
//   if (error instanceof ApiError && (error.status === 409 || error.status === 422)) {
//     return { title, message: error.message };
//   }
//   return resetNotice(error, title);
// }
//
// /** BS-37 "Chỉ định xét nghiệm": pick tests from the catalogue and send them to the lab; BS-38 shows them afterwards. */
// export default function LabOrderScreen() {
//   const router = useRouter();
//   const insets = useSafeAreaInsets();
//   const { id } = useLocalSearchParams<{ id: string }>();
//   const [state, setState] = useState<LoadState>({ kind: 'loading' });
//   const [query, setQuery] = useState('');
//   const [selected, setSelected] = useState<string[]>([]);
//   const [submitting, setSubmitting] = useState(false);
//   const [notice, setNotice] = useState<ResetNotice | undefined>();
//
//   const load = useCallback(() => {
//     let active = true;
//     Promise.all([getRecord(id), listLabCatalog(), getLabOrders(id)])
//       .then(([record, catalog, orders]) => {
//         if (active) {
//           setState({ kind: 'ready', record, catalog, ordered: orders.orders.map((order) => order.catalogId), now: new Date() });
//         }
//       })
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
//   function toggle(catalogId: string) {
//     setNotice(undefined);
//     setSelected((list) => (list.includes(catalogId) ? list.filter((item) => item !== catalogId) : [...list, catalogId]));
//   }
//
//   async function handleSubmit() {
//     setSubmitting(true);
//     setNotice(undefined);
//     try {
//       await submitLabOrders(id, selected);
//       router.replace({ pathname: '/record/[id]/lab-results', params: { id } });
//     } catch (error) {
//       setNotice(submitNotice(error));
//     } finally {
//       setSubmitting(false);
//     }
//   }
//
//   const header = <RecordHeader title="Chỉ định xét nghiệm" subtitle={id} icon="close" />;
//
//   if (state.kind !== 'ready') {
//     return (
//       <RecordScreen header={header}>
//         {state.kind === 'loading' ? (
//           <AttachmentLoading />
//         ) : (
//           <AttachmentError
//             title="Không tải được danh mục xét nghiệm"
//             status={state.error instanceof ApiError ? state.error.status : undefined}
//             traceId={state.error instanceof Error && 'traceId' in state.error ? String(state.error.traceId) : undefined}
//             onRetry={handleRetry}
//           />
//         )}
//       </RecordScreen>
//     );
//   }
//
//   const { record, catalog, ordered, now } = state;
//   const visible = catalog.filter((item) => fold(item.name).includes(fold(query.trim())));
//   const count = selected.length;
//   const patient = `${record.patient.name} (${record.patient.code})`;
//
//   return (
//     <RecordScreen
//       header={header}
//       patientBar={<RecordPatientBar patient={record.patient} now={now} badge={record.status} />}
//       footer={
//         // No fill and no border, like the other button bars: the page gradient shows through.
//         <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 16) }]}>
//           <ThemedText themeColor="inkSecondary" style={styles.note}>
//             {count > 0
//               ? `Gửi ${count} chỉ định cho khoa Xét nghiệm, bệnh nhân ${patient}. Không sửa được sau khi khoa nhận mẫu.`
//               : `Chọn xét nghiệm cần chỉ định cho bệnh nhân ${patient}. Không sửa được sau khi khoa nhận mẫu.`}
//           </ThemedText>
//           <Button
//             label={count > 0 ? `Gửi ${count} chỉ định` : 'Gửi chỉ định'}
//             shape="pill"
//             elevated
//             loading={submitting}
//             disabled={count === 0}
//             onPress={() => void handleSubmit()}
//           />
//         </View>
//       }>
//       <View style={styles.list}>
//         <PatientInput
//           accessibilityLabel="Tìm xét nghiệm"
//           prefixIcon="SearchOutlined"
//           placeholder="Tìm xét nghiệm"
//           value={query}
//           onChangeText={setQuery}
//           autoCapitalize="none"
//           autoCorrect={false}
//         />
//         <View>
//           {visible.map((item) => {
//             const locked = ordered.includes(item.id);
//             return (
//               <LabOrderRow
//                 key={item.id}
//                 name={item.name}
//                 groupLabel={item.groupLabel}
//                 checked={locked || selected.includes(item.id)}
//                 locked={locked}
//                 onToggle={() => toggle(item.id)}
//               />
//             );
//           })}
//         </View>
//       </View>
//       {notice ? <AuthNoticeCard tone="error" icon="CloseCircleFilled" title={notice.title} message={notice.message} /> : null}
//     </RecordScreen>
//   );
// }
//
// const styles = StyleSheet.create({
//   list: {
//     gap: 10,
//   },
//   bar: {
//     gap: 8,
//     paddingTop: 10,
//     paddingHorizontal: 24,
//   },
//   note: {
//     fontSize: 13,
//     lineHeight: 19,
//   },
// });
//
