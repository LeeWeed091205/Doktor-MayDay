// DISABLED 2026-12-14: the template-based record flow is replaced by src/doctor/pages/medical-record/* (record types CAP/MAN, sections of the backend).
// The original source is kept below, commented out, for reference.

export default function DisabledScreen() {
  return null;
}

// import { useLocalSearchParams, useRouter } from 'expo-router';
// import { Fragment, useCallback, useEffect, useState } from 'react';
// import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
//
// import { getRecord, summarizeParts, type MedicalRecord, type PartStatus } from '@/doctor/api/records';
// import { resetNotice } from '@/shared/auth/reset-error';
// import { AuthBackground } from '@/shared/components/auth/auth-background';
// import { AuthNoticeCard } from '@/shared/components/auth/auth-notice-card';
// import { AntIcon } from '@/shared/components/icons/ant-icon';
// import type { AntIconName } from '@/shared/components/icons/ant-icon-paths';
// import { RecordActionBar } from '@/doctor/components/records/record-action-bar';
// import { RecordHeader } from '@/doctor/components/records/record-header';
// import { RecordPatientBar } from '@/doctor/components/records/record-patient-bar';
// import { RecordScreen } from '@/doctor/components/records/record-screen';
// import { RecordTag } from '@/shared/components/records/record-tag';
// import { SaveChip } from '@/doctor/components/records/save-chip';
// import { ThemedText } from '@/shared/components/themed-text';
// import { Button } from '@/shared/components/ui/button';
// import { MedicalRecordIllustration } from '@/shared/components/worklist/illustrations/medical-record';
// import { Colors, Radius } from '@/shared/constants/theme';
//
// type LoadState =
//   | { kind: 'loading' }
//   | { kind: 'ready'; record: MedicalRecord; now: Date }
//   | { kind: 'error'; error: unknown };
//
// const PART_LOOK: Record<PartStatus, { icon: AntIconName; color: string }> = {
//   done: { icon: 'CheckCircleFilled', color: Colors.success },
//   partial: { icon: 'EditFilled', color: Colors.primary },
//   empty: { icon: 'MinusCircleOutlined', color: Colors.inkTertiary },
//   his: { icon: 'CloudDownloadOutlined', color: Colors.primary },
//   photos: { icon: 'PictureFilled', color: Colors.primary },
// };
//
// /** "Phân loại: …" of the A0 card: waits for the diagnosis (B6) until the doctor has chosen one. */
// function classification(record: MedicalRecord): string {
//   const main = record.diagnosis?.main;
//   if (!main) {
//     return 'Phân loại: chờ mục B6';
//   }
//   const parts = [
//     main === 'cindu' ? undefined : `CSU${record.diagnosis?.csuGroup ? ` ${record.diagnosis.csuGroup}` : ''}`,
//     ...(main === 'csu' ? [] : (record.diagnosis?.cinduGroups ?? [])),
//   ].filter(Boolean);
//   return `Phân loại: ${parts.join(' + ') || 'đã chọn'}`;
// }
//
// /** BS-31: overview of the parts of a record, with the progress of each. */
// export default function RecordOverviewScreen() {
//   const router = useRouter();
//   const { id } = useLocalSearchParams<{ id: string }>();
//   const [state, setState] = useState<LoadState>({ kind: 'loading' });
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
//   function handleRetry() {
//     setState({ kind: 'loading' });
//     load();
//   }
//
//   // A completed record is read only: its overview gives way to the read-only view (BS-43).
//   const completedId = state.kind === 'ready' && state.record.status === 'completed' ? state.record.recordId : undefined;
//   useEffect(() => {
//     if (completedId) {
//       router.replace({ pathname: '/record/[id]/completed', params: { id: completedId } });
//     }
//   }, [completedId, router]);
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
//             {/* Copy drafted by the agent: the design has no load-error state for BS-31. Needs designer sign-off. */}
//             <AuthNoticeCard tone="error" icon="CloseCircleFilled" {...resetNotice(state.error, 'Không tải được bệnh án')} />
//             <Button label="Thử lại" shape="pill" onPress={handleRetry} />
//           </View>
//         )}
//       </AuthBackground>
//     );
//   }
//
//   const { record, now } = state;
//   const progress = summarizeParts(record);
//
//   return (
//     <RecordScreen
//       header={
//         <RecordHeader
//           title="Bệnh án mày đay mạn"
//           subtitle={`${record.recordId} · ${record.templateName}`}
//           right={<SaveChip status="saved" savedAt={record.savedAt} />}
//         />
//       }
//       patientBar={<RecordPatientBar patient={record.patient} now={now} badge={record.status} />}
//       alert={
//         // The "Xem" link opens the urgent alert (BS-51). The alert is the design's sample one: the record has no link to it yet.
//         <View style={styles.alert}>
//           <AntIcon name="WarningFilled" size={16} color={Colors.onPrimary} />
//           <ThemedText themeColor="onPrimary" style={styles.alertText}>
//             Cảnh báo khẩn 09:32 · Phù môi, khó thở nhẹ
//           </ThemedText>
//         </View>
//       }
//       footer={
//         <RecordActionBar
//           nextLabel="Tiếp tục điền B2"
//           onNext={() => router.push({ pathname: '/record/[id]/course', params: { id } })}
//         />
//       }>
//       <View style={styles.a0}>
//         <View style={styles.a0Head}>
//           <ThemedText style={styles.a0Title}>A0 · Mã hồ sơ & phân loại</ThemedText>
//           <RecordTag label="Tự động" />
//         </View>
//         <View style={styles.a0Tags}>
//           <RecordTag label={record.recordId} tone="blue" />
//           <RecordTag label={classification(record)} />
//         </View>
//         <ThemedText themeColor="inkTertiary" style={styles.a0Note}>
//           Cập nhật theo Chẩn đoán xác định, không nhập tay
//         </ThemedText>
//         <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.a0Art}>
//           <MedicalRecordIllustration size={84} />
//         </View>
//       </View>
//
//       <View>
//         <ThemedText accessibilityRole="header" themeColor="inkTertiary" style={styles.listTitle}>
//           CÁC PHẦN BỆNH ÁN · {progress.done}/{progress.total} XONG
//         </ThemedText>
//         {progress.parts.map((part) => {
//           const look = PART_LOOK[part.status];
//           const row = (
//             <View accessible accessibilityLabel={`${part.key} ${part.title}: ${part.label}`} style={styles.row}>
//               <ThemedText themeColor="inkTertiary" style={styles.rowKey}>
//                 {part.key.replace('-', '–')}
//               </ThemedText>
//               <ThemedText style={styles.rowTitle}>{part.title}</ThemedText>
//               <View style={styles.rowStatus}>
//                 <AntIcon name={look.icon} size={14} color={look.color} />
//                 <ThemedText style={[styles.rowStatusText, { color: look.color }]}>{part.label}</ThemedText>
//               </View>
//             </View>
//           );
//           // Only part D (photos) leads somewhere: it opens BS-39. The other parts stay display only.
//           return part.key === 'D' ? (
//             <Pressable
//               key={part.key}
//               accessibilityRole="link"
//               onPress={() => router.push({ pathname: '/record/[id]/photos', params: { id } })}>
//               {row}
//             </Pressable>
//           ) : (
//             <Fragment key={part.key}>{row}</Fragment>
//           );
//         })}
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
//   alert: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 8,
//     marginTop: 10,
//     marginHorizontal: 16,
//     paddingVertical: 10,
//     paddingHorizontal: 12,
//     borderRadius: 12,
//     backgroundColor: Colors.error,
//   },
//   alertText: {
//     flex: 1,
//     fontSize: 13,
//     lineHeight: 20,
//     fontWeight: 600,
//   },
//   alertLink: {
//     fontSize: 13,
//     lineHeight: 20,
//     fontWeight: 600,
//     textDecorationLine: 'underline',
//   },
//   a0: {
//     overflow: 'hidden',
//     gap: 8,
//     paddingVertical: 14,
//     paddingLeft: 16,
//     paddingRight: 88,
//     borderRadius: Radius.card,
//     borderWidth: 1,
//     borderColor: Colors.borderSecondary,
//     backgroundColor: Colors.background,
//   },
//   a0Head: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 8,
//   },
//   a0Title: {
//     flex: 1,
//     fontSize: 14,
//     lineHeight: 20,
//     fontWeight: 600,
//   },
//   a0Tags: {
//     flexDirection: 'row',
//     flexWrap: 'wrap',
//     gap: 8,
//   },
//   a0Note: {
//     fontSize: 12,
//     lineHeight: 18,
//   },
//   a0Art: {
//     position: 'absolute',
//     right: -6,
//     bottom: -10,
//     opacity: 0.95,
//   },
//   listTitle: {
//     paddingBottom: 4,
//     fontSize: 13,
//     lineHeight: 20,
//     fontWeight: 600,
//   },
//   row: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 12,
//     minHeight: 50,
//     borderBottomWidth: 1,
//     borderBottomColor: Colors.borderSecondary,
//   },
//   rowKey: {
//     width: 36,
//     fontSize: 13,
//     lineHeight: 20,
//     fontWeight: 600,
//   },
//   rowTitle: {
//     flex: 1,
//     fontSize: 15,
//     lineHeight: 22,
//   },
//   rowStatus: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 4,
//   },
//   rowStatusText: {
//     fontSize: 12,
//     lineHeight: 18,
//     fontWeight: 600,
//   },
// });
//
