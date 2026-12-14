// DISABLED 2026-12-14: the template-based record flow is replaced by src/doctor/pages/medical-record/* (record types CAP/MAN, sections of the backend).
// The original source is kept below, commented out, for reference.

export default function DisabledScreen() {
  return null;
}

// import { useLocalSearchParams, useRouter } from 'expo-router';
// import { useCallback, useEffect, useRef, useState } from 'react';
// import { StyleSheet, View } from 'react-native';
// import { useSafeAreaInsets } from 'react-native-safe-area-context';
//
// import { ApiError } from '@/shared/api/client';
// import { getRecord, type MedicalRecord } from '@/doctor/api/records';
// import { getSyncConflicts, resolveSyncConflicts, type SyncChoice, type SyncConflictsResult } from '@/doctor/api/sync';
// import { resetNotice, type ResetNotice } from '@/shared/auth/reset-error';
// import { AttachmentEmpty, AttachmentError, AttachmentLoading } from '@/doctor/components/attachments/attachment-states';
// import { AuthNoticeCard } from '@/shared/components/auth/auth-notice-card';
// import { RecordHeader } from '@/doctor/components/records/record-header';
// import { RecordPatientBar } from '@/doctor/components/records/record-patient-bar';
// import { RecordScreen } from '@/doctor/components/records/record-screen';
// import { ConflictNotice } from '@/doctor/components/sync/conflict-notice';
// import { ConflictOption } from '@/doctor/components/sync/conflict-option';
// import { ThemedText } from '@/shared/components/themed-text';
// import { Button } from '@/shared/components/ui/button';
//
// type LoadState =
//   | { kind: 'loading' }
//   | { kind: 'ready'; record: MedicalRecord; result: SyncConflictsResult; now: Date }
//   | { kind: 'error'; error: unknown };
//
// function saveNotice(error: unknown): ResetNotice {
//   const title = 'Không đồng bộ được';
//   // 409 and 422 carry a sentence written for the doctor; anything else gets the generic copy.
//   if (error instanceof ApiError && (error.status === 409 || error.status === 422)) {
//     return { title, message: error.message };
//   }
//   return resetNotice(error, title);
// }
//
// /** BS-44 "Xung đột đồng bộ": for each field changed offline and on the server, the doctor keeps one of the two copies. */
// export default function SyncConflictScreen() {
//   const router = useRouter();
//   const insets = useSafeAreaInsets();
//   const { id } = useLocalSearchParams<{ id: string }>();
//   const [state, setState] = useState<LoadState>({ kind: 'loading' });
//   const [choices, setChoices] = useState<Record<string, SyncChoice>>({});
//   const [saving, setSaving] = useState(false);
//   const [notice, setNotice] = useState<ResetNotice | undefined>();
//
//   // Set synchronously on press: `saving` state alone lets two presses in the same frame both reach the API.
//   const savingRef = useRef(false);
//   const cancelLoad = useRef<() => void>(() => {});
//
//   const load = useCallback(() => {
//     let active = true;
//     Promise.all([getRecord(id), getSyncConflicts(id)])
//       .then(([record, result]) => {
//         if (active) {
//           // Every field starts on "Bản trên máy này", as the design draws it.
//           setChoices(Object.fromEntries(result.conflicts.map((conflict) => [conflict.id, 'local' as const])));
//           setState({ kind: 'ready', record, result, now: new Date() });
//         }
//       })
//       .catch((error: unknown) => active && setState({ kind: 'error', error }));
//     return () => {
//       active = false;
//     };
//   }, [id]);
//
//   useEffect(() => {
//     cancelLoad.current = load();
//     return () => cancelLoad.current();
//   }, [load]);
//
//   function handleRetry() {
//     cancelLoad.current();
//     setState({ kind: 'loading' });
//     cancelLoad.current = load();
//   }
//
//   function goToRecord() {
//     router.replace({ pathname: '/record/[id]', params: { id } });
//   }
//
//   async function handleSave() {
//     if (savingRef.current) {
//       return;
//     }
//     savingRef.current = true;
//     setSaving(true);
//     setNotice(undefined);
//     try {
//       await resolveSyncConflicts(id, choices);
//       goToRecord();
//     } catch (error) {
//       setNotice(saveNotice(error));
//     } finally {
//       savingRef.current = false;
//       setSaving(false);
//     }
//   }
//
//   const header = <RecordHeader title="Xung đột đồng bộ" subtitle={id} icon="close" />;
//
//   if (state.kind !== 'ready') {
//     return (
//       <RecordScreen header={header}>
//         {state.kind === 'loading' ? (
//           <AttachmentLoading />
//         ) : (
//           <AttachmentError
//             title="Không tải được xung đột đồng bộ"
//             status={state.error instanceof ApiError ? state.error.status : undefined}
//             traceId={
//               state.error instanceof Error && 'traceId' in state.error && typeof state.error.traceId === 'string'
//                 ? state.error.traceId
//                 : undefined
//             }
//             onRetry={handleRetry}
//           />
//         )}
//       </RecordScreen>
//     );
//   }
//
//   const { record, result, now } = state;
//   const bar = (button: React.ReactNode) => (
//     // No fill and no border, like the other button bars: the page gradient shows through.
//     <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 16) }]}>{button}</View>
//   );
//
//   if (result.conflicts.length === 0) {
//     return (
//       <RecordScreen
//         header={header}
//         patientBar={<RecordPatientBar patient={record.patient} now={now} badge={record.status} />}
//         footer={bar(<Button label="Về bệnh án" shape="pill" onPress={goToRecord} />)}>
//         {/* Copy drafted by the agent: the design draws only the screen with conflicts. */}
//         <AttachmentEmpty text="Không có xung đột cần xử lý." />
//       </RecordScreen>
//     );
//   }
//
//   return (
//     <RecordScreen
//       header={header}
//       patientBar={<RecordPatientBar patient={record.patient} now={now} badge={record.status} />}
//       footer={bar(
//         <Button label="Lưu lựa chọn & đồng bộ" shape="pill" elevated loading={saving} onPress={() => void handleSave()} />,
//       )}>
//       <View style={styles.content}>
//         <ConflictNotice offlineFrom={result.offlineFrom} offlineTo={result.offlineTo} count={result.conflicts.length} />
//         {result.conflicts.map((conflict) => (
//           <View key={conflict.id} accessibilityRole="radiogroup" style={styles.field}>
//             <ThemedText style={styles.fieldLabel}>{conflict.fieldLabel}</ThemedText>
//             <ConflictOption
//               label="Bản trên máy này"
//               value={conflict.local}
//               selected={choices[conflict.id] === 'local'}
//               disabled={saving}
//               onPress={() => setChoices((current) => ({ ...current, [conflict.id]: 'local' }))}
//             />
//             <ConflictOption
//               label={`Máy chủ · ${conflict.serverBy}`}
//               value={conflict.server}
//               selected={choices[conflict.id] === 'server'}
//               disabled={saving}
//               onPress={() => setChoices((current) => ({ ...current, [conflict.id]: 'server' }))}
//             />
//           </View>
//         ))}
//         <ThemedText themeColor="inkTertiary" style={styles.synced}>
//           Các trường không xung đột ({result.syncedCount}) đã đồng bộ.
//         </ThemedText>
//         {notice ? (
//           <AuthNoticeCard tone="error" icon="CloseCircleFilled" title={notice.title} message={notice.message} />
//         ) : null}
//       </View>
//     </RecordScreen>
//   );
// }
//
// const styles = StyleSheet.create({
//   content: {
//     gap: 18,
//   },
//   field: {
//     gap: 8,
//   },
//   fieldLabel: {
//     fontSize: 15,
//     lineHeight: 22,
//     fontWeight: 600,
//   },
//   synced: {
//     fontSize: 13,
//     lineHeight: 20,
//   },
//   bar: {
//     paddingTop: 12,
//     paddingHorizontal: 24,
//   },
// });
//
